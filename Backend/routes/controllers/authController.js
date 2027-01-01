const pool = require('../../config/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const recordSession = require('../../utils/recordSession');
const { ensureAdminChatEmployeeId } = require('../../utils/adminChatIdentity');

// Login user (employee or admin)
// Uses email and password_temp from employee_onboarding table
// Also checks admin table for admin users
exports.login = async (req, res) => {
  let connection;
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required'
      });
    }

    connection = await pool.getConnection();

    // First check if user is an admin
    const [adminUsers] = await connection.query(
      `SELECT 
        id,
        email,
        password,
        full_name,
        status
       FROM admin_users
       WHERE email = ? AND status = 'Active'`,
      [email]
    );

    if (adminUsers.length > 0) {
      const admin = adminUsers[0];

      // Check if password matches
      const isPasswordValid = await bcrypt.compare(password, admin.password);

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      // Chat FKs require employee_onboarding.id — map Super Admin to a stable chat identity
      const chatEmployeeId = await ensureAdminChatEmployeeId(admin, connection);

      // Generate JWT token for admin
      const token = jwt.sign(
        {
          userId: admin.id,
          employeeId: chatEmployeeId,
          email: admin.email,
          name: admin.full_name,
          role: 'admin'
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRY || '24h' }
      );

      await recordSession(connection, req, {
        employee_id: chatEmployeeId,
        email: admin.email,
        name: admin.full_name,
      }, token);

      console.log(
        `✅ Admin login successful for ${admin.email} (chat employeeId=${chatEmployeeId})`,
      );

      res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
          id: admin.id,
          userId: admin.id,
          employeeId: chatEmployeeId,
          name: admin.full_name,
          email: admin.email,
          role: 'admin',
          department: 'Administration',
          position: 'Admin',
          token: token,
          requestPasswordChange: false
        }
      });

      return;
    }

    // Query user_as_employees table for authentication (synced via triggers)
    const [users] = await connection.query(
      `SELECT 
        id,
        employee_id,
        name,
        email,
        password,
        department,
        position,
        designation,
        status,
        request_password_change
       FROM user_as_employees
       WHERE email = ? AND status = 'Active'`,
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    const user = users[0];

    // Check if password matches from user_as_employees table
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.id,
        employeeId: user.employee_id,
        email: user.email,
        name: user.name,
        role: user.department,
        designation: user.designation
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRY || '24h' }
    );

    await recordSession(connection, req, user, token);

    const [employeeData] = await connection.query(
      `SELECT device_user_id FROM employee_onboarding WHERE employee_id = ? OR email = ?`,
      [user.employee_id, user.email]
    );

    const deviceUserId = employeeData[0]?.device_user_id || null;

    console.log(`✅ Login successful for ${user.email}`);
    console.log(`✅ Login successful for ${deviceUserId}`);


    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        userId: user.id,
        employeeId: user.employee_id,
        name: user.name,
        email: user.email,
        department: user.department,
        position: user.position,
        designation: user.designation,
        role: user.department,
        token: token,
        device_user_id: deviceUserId,
        requestPasswordChange: user.request_password_change === 1
      }
    });

  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Get user session info
exports.getSession = async (req, res) => {
  try {
    const userId = req.user?.userId; // From JWT middleware

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    const connection = await pool.getConnection();

    try {
      const [users] = await connection.query(
        `SELECT 
          id,
          employee_id,
          name,
          email,
          department,
          position,
          designation,
          request_password_change,
          status
         FROM user_as_employees
         WHERE id = ? AND status = 'Active'`,
        [userId]
      );

      if (users.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.status(200).json({
        success: true,
        data: users[0]
      });

    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('❌ Session error:', error);
    res.status(500).json({
      success: false,
      message: 'Session fetch failed',
      error: error.message
    });
  }
};

// Logout user
exports.logout = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const { token } = req.body; // Token from request body

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    const connection = await pool.getConnection();

    try {
      // Record logout if token is provided
      if (token) {
        const [sessionInfo] = await connection.query(
          `SELECT employee_id, email, device_type FROM user_system_info WHERE session_token = ?`,
          [token]
        );

        if (sessionInfo.length > 0) {
          const session = sessionInfo[0];

          // Update logout time
          await connection.query(
            `UPDATE user_system_info SET logout_time = NOW(), is_active = 0 WHERE session_token = ?`,
            [token]
          );

          // Update concurrent sessions
          const deviceField = session.device_type === 'PC' ? 'pc_count' :
            session.device_type === 'Mobile' ? 'mobile_count' :
              session.device_type === 'Tablet' ? 'tablet_count' : 'other_count';

          await connection.query(
            `UPDATE user_concurrent_sessions SET 
              total_active_sessions = total_active_sessions - 1,
              ${deviceField} = GREATEST(0, ${deviceField} - 1)
             WHERE employee_id = ?`,
            [session.employee_id]
          );

          console.log(`📱 Logout recorded for employee ${session.employee_id}`);
        }
      }

      console.log(`✅ Logout successful for user ${userId}`);

      res.status(200).json({
        success: true,
        message: 'Logout successful'
      });

    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('❌ Logout error:', error);
    res.status(500).json({
      success: false,
      message: 'Logout failed',
      error: error.message
    });
  }
};

// Logout user without forcing or triggering any attendance checkout logic
exports.logoutNoCheckout = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const { token } = req.body; // Token from request body

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    const connection = await pool.getConnection();

    try {
      // Mark session as inactive but do not trigger any attendance checkout behavior
      if (token) {
        const [sessionInfo] = await connection.query(
          `SELECT employee_id, email, device_type FROM user_system_info WHERE session_token = ?`,
          [token]
        );

        if (sessionInfo.length > 0) {
          const session = sessionInfo[0];

          // Update logout time and flag it as a normal logout without checkout
          await connection.query(
            `UPDATE user_system_info SET logout_time = NOW(), is_active = 0 WHERE session_token = ?`,
            [token]
          );

          // Update concurrent sessions counts
          const deviceField = session.device_type === 'PC' ? 'pc_count' :
            session.device_type === 'Mobile' ? 'mobile_count' :
              session.device_type === 'Tablet' ? 'tablet_count' : 'other_count';

          await connection.query(
            `UPDATE user_concurrent_sessions SET 
              total_active_sessions = GREATEST(0, total_active_sessions - 1),
              ${deviceField} = GREATEST(0, ${deviceField} - 1)
             WHERE employee_id = ?`,
            [session.employee_id]
          );

          console.log(`📱 Logout (no-checkout) recorded for employee ${session.employee_id}`);
        }
      }

      console.log(`✅ Logout (no-checkout) successful for user ${userId}`);

      res.status(200).json({
        success: true,
        message: 'Logout (no-checkout) successful'
      });

    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('❌ Logout (no-checkout) error:', error);
    res.status(500).json({
      success: false,
      message: 'Logout (no-checkout) failed',
      error: error.message
    });
  }
};

// Update password
exports.updatePassword = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const { newPassword } = req.body;

    if (!userId || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'User ID and new password are required'
      });
    }

    // Only for the forced change after first login. Everyone else uses /me/password with the current one.
    if (['admin', 'super_admin'].includes(String(req.user.role).toLowerCase())) {
      return res.status(403).json({ success: false, message: 'Change your password from My Settings' });
    }

    const connection = await pool.getConnection();

    try {
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Update password in user_as_employees only
      // Note: We don't update employee_onboarding to avoid trigger conflicts
      // The password_temp in onboarding remains as the original temp password
      const [result] = await connection.query(
        `UPDATE user_as_employees 
         SET password = ?,
             request_password_change = FALSE,
             updated_at = NOW()
         WHERE id = ? AND request_password_change = 1`,
        [hashedPassword, userId]
      );

      if (!result.affectedRows) {
        return res.status(403).json({ success: false, message: 'Change your password from My Settings' });
      }

      console.log(`✅ Password updated for user ${userId}`);

      res.status(200).json({
        success: true,
        message: 'Password updated successfully'
      });

    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('❌ Password update error:', error);
    res.status(500).json({
      success: false,
      message: 'Password update failed',
      error: error.message
    });
  }
};

// Get all users (for admin)
exports.getAllUsers = async (req, res) => {
  try {
    const connection = await pool.getConnection();

    try {
      const [users] = await connection.query(
        `SELECT 
          id,
          employee_id,
          name,
          email,
          department,
          position,
          status,
          created_at,
          updated_at
         FROM employee_onboarding
         WHERE status = 'Active'
         ORDER BY created_at DESC`
      );

      res.status(200).json({
        success: true,
        data: users,
        total: users.length
      });

    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('❌ Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message
    });
  }
};

// Get user by email
exports.getUserByEmail = async (req, res) => {
  try {
    const { email } = req.params;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email is required'
      });
    }

    const connection = await pool.getConnection();

    try {
      const [users] = await connection.query(
        `SELECT 
          id,
          employee_id,
          name,
          email,
          department,
          position,
          status,
          request_password_change
         FROM employee_onboarding
         WHERE email = ?`,
        [email]
      );

      if (users.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.status(200).json({
        success: true,
        data: users[0]
      });

    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('❌ Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch user',
      error: error.message
    });
  }
};

// Deactivate user
exports.deactivateUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: 'User ID is required'
      });
    }

    const connection = await pool.getConnection();

    try {
      await connection.query(
        `UPDATE employee_onboarding SET status = 'Inactive' WHERE id = ?`,
        [userId]
      );

      console.log(`✅ User ${userId} deactivated`);

      res.status(200).json({
        success: true,
        message: 'User deactivated successfully'
      });

    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('❌ Deactivate user error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to deactivate user',
      error: error.message
    });
  }
};

// Get IP address information
exports.getIPInfo = async (req, res) => {
  try {
    // Get IP from request headers (works with proxies)
    let ipAddress = req.ip ||
      req.connection.remoteAddress ||
      req.socket.remoteAddress ||
      req.connection.socket?.remoteAddress;

    // Remove IPv6 prefix if present
    if (ipAddress && ipAddress.includes(':')) {
      ipAddress = ipAddress.split(':').pop();
    }

    res.status(200).json({
      success: true,
      ipAddress: ipAddress || 'Unknown',
      timestamp: new Date()
    });

  } catch (error) {
    console.error('❌ IP info error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch IP information',
      error: error.message
    });
  }
};
