// Every issued JWT needs a user_system_info row, or the auth middleware logs "Session token not found"
// and logout cannot revoke it. Never throws: a recording failure must not fail the login.
module.exports = async function recordSession(connection, req, user, token) {
  // Record login in user_system_info table with device info from client
  const deviceInfo = {
    deviceType: req.body.deviceType || 'PC',
    deviceName: req.body.deviceName || 'Unknown Device',
    browser: req.body.browser || 'Unknown Browser',
    os: req.body.os || 'Unknown OS',
    ipAddress: req.body.ipAddress || req.ip,
    hostname: req.body.hostname || 'Unknown Host',
    macAddress: req.body.macAddress || 'N/A',
    userAgent: req.body.userAgent || req.headers['user-agent'],
    country: req.body.country || 'Unknown',
    city: req.body.city || 'Unknown',
    timezone: req.body.timezone || 'Unknown'
  };

  try {
    // Use onboarding employee id (user.employee_id) to satisfy foreign key reference
    await connection.query(
      `INSERT INTO user_system_info 
       (employee_id, email, name, session_token, device_type, device_name, browser, os, 
        ip_address, hostname, mac_address, user_agent, country, city, timezone, login_time, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), 1)`,
      [user.employee_id, user.email, user.name, token, deviceInfo.deviceType, deviceInfo.deviceName,
      deviceInfo.browser, deviceInfo.os, deviceInfo.ipAddress, deviceInfo.hostname,
      deviceInfo.macAddress, deviceInfo.userAgent, deviceInfo.country, deviceInfo.city,
      deviceInfo.timezone]
    );

    console.log(`✅ Login recorded for ${user.email} - Device: ${deviceInfo.deviceType}`);

    // Update or create concurrent sessions record
    const [existingSession] = await connection.query(
      `SELECT * FROM user_concurrent_sessions WHERE employee_id = ?`,
      [user.employee_id]
    );

    const deviceType = deviceInfo.deviceType;

    if (existingSession.length > 0) {
      const deviceField = deviceType === 'PC' ? 'pc_count' :
        deviceType === 'Mobile' ? 'mobile_count' :
          deviceType === 'Tablet' ? 'tablet_count' : 'other_count';

      await connection.query(
        `UPDATE user_concurrent_sessions SET 
          total_active_sessions = total_active_sessions + 1,
          ${deviceField} = ${deviceField} + 1
         WHERE employee_id = ?`,
        [user.employee_id]
      );
    } else {
      const deviceCounts = {
        PC: deviceType === 'PC' ? 1 : 0,
        Mobile: deviceType === 'Mobile' ? 1 : 0,
        Tablet: deviceType === 'Tablet' ? 1 : 0,
        Other: !['PC', 'Mobile', 'Tablet'].includes(deviceType) ? 1 : 0
      };

      await connection.query(
        `INSERT INTO user_concurrent_sessions 
         (employee_id, email, total_active_sessions, pc_count, mobile_count, tablet_count, other_count)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [user.employee_id, user.email, 1, deviceCounts.PC, deviceCounts.Mobile, deviceCounts.Tablet, deviceCounts.Other]
      );
    }

    console.log(`📱 Session recorded for ${user.email} on ${deviceType} from IP ${deviceInfo.ipAddress}`);
  } catch (sessionError) {
    console.warn('⚠️ Failed to record session info:', sessionError.message);
    // Try a minimal fallback update or insert to ensure the session is recorded
    try {
      // First check if this token already exists
      const [existingToken] = await connection.query(
        `SELECT id FROM user_system_info WHERE session_token = ?`,
        [token]
      );

      if (existingToken.length > 0) {
        // Update existing token record
        await connection.query(
          `UPDATE user_system_info SET 
            employee_id = ?, email = ?, name = ?, ip_address = ?, 
            is_active = 1, login_time = NOW()
           WHERE session_token = ?`,
          [user.employee_id, user.email, user.name, deviceInfo.ipAddress, token]
        );
        console.log(`✅ Fallback session record updated for ${user.email}`);
      } else {
        // Insert new token record
        await connection.query(
          `INSERT INTO user_system_info (employee_id, email, name, session_token, ip_address, login_time, is_active) VALUES (?, ?, ?, ?, ?, NOW(), 1)`,
          [user.employee_id, user.email, user.name, token, deviceInfo.ipAddress]
        );
        console.log(`✅ Fallback session record created for ${user.email}`);
      }
    } catch (fallbackErr) {
      console.warn('⚠️ Fallback session creation failed:', fallbackErr.message);
    }
    // Don't fail the login if session recording fails
  }
};
