const express = require("express");
const http = require("http");  // ✅ ONLY ADD THIS - for Socket.IO
const socketIO = require("socket.io");  // ✅ ONLY ADD THIS - Socket.IO library
const cors = require("cors");
const schedule = require("node-schedule");

require("dotenv").config();
const {
  getPakistanISO,
  getPakistanDate,
  getPakistanDateString,
} = require("./utils/timezone");
const pool = require("./config/database");
const {
  getCompanyCalendarEntries,
  isWeekendDate,
} = require("./utils/companyCalendar");

const app = express();
const server = http.createServer(app);  // ✅ ONLY ADD THIS - create HTTP server

// Serve static files for uploads
app.use("/uploads", express.static("uploads"));

// ============================================================
// ✅ SOCKET.IO SETUP (NEW - WON'T BREAK ANYTHING)
// ============================================================
const io = socketIO(server, {
  cors: {
    origin: [
      "http://localhost:3000",
      "http://localhost:5000",
      "http://127.0.0.1:3000",
      "http://127.0.0.1:5000",
      "http://192.168.100.14:3000",
      "http://192.168.100.14:5000",
      "http://100.126.74.55:3000",
      "http://169.254.83.107:3000",
      "http://localhost:5000",
      "https://digious-crm-old-official.vercel.app",
      "https://digious-crm.vercel.app",
      "https://digious-crm-6967.vercel.app"
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"]
  },
  transports: ["websocket", "polling"],
  maxHttpBufferSize: 1e8
});

// Make io available globally for routes
global.io = io;
app.set("io", io);

const chatSocket = require('./sockets/chatSocket');
const jwt = require('jsonwebtoken');
const { resolveChatUserId } = require('./utils/adminChatIdentity');

// Apply Socket.IO JWT Authentication Middleware
io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    console.warn("🔌 [Socket.IO] Connection attempt blocked - No token provided");
    return next(new Error("Authentication error: No token provided"));
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Always use employee_onboarding.id for chat (admins are mapped via ensureAdminChatEmployeeId)
    // Never trust admin_users.id — old JWTs without employeeId must be remapped by email/role
    socket.userId = await resolveChatUserId(decoded);
    socket.userRole = decoded.role || null;
    socket.userName = decoded.name || null;
    socket.adminUserId = decoded.userId || null;
    if (!socket.userId) {
      console.warn(
        "🔌 [Socket.IO] Connection blocked - could not resolve chat user id for",
        decoded.email || decoded.userId,
      );
      return next(new Error("Authentication error: Missing chat user id"));
    }
    console.log(
      `🔌 [Socket.IO] Auth OK email=${decoded.email || "n/a"} jwt.employeeId=${decoded.employeeId ?? "none"} → chatUserId=${socket.userId}`,
    );
    next();
  } catch (err) {
    console.warn("🔌 [Socket.IO] Connection attempt blocked - Invalid token:", err.message);
    return next(new Error("Authentication error: Invalid token"));
  }
});

// Initialize Chat Sockets
chatSocket(io);

// Middleware
// Increase request body size to accommodate base64 image uploads (e.g., profile/banner/images)
app.use(express.json({ limit: process.env.REQUEST_SIZE_LIMIT || "20mb" }));
app.use(
  express.urlencoded({
    extended: true,
    limit: process.env.REQUEST_SIZE_LIMIT || "20mb",
  }),
);

// CORS Configuration
const corsOptions = {
  origin: function (origin, callback) {
    // Base allowed origins - always allow localhost for development
    const allowedOrigins = [
      "http://localhost:3000",
      "http://localhost:5000",
      "http://127.0.0.1:3000",
      "http://127.0.0.1:5000",
      "http://192.168.100.14:3000",
      "http://192.168.100.14:5000",
      "http://100.126.74.55:3000",
      "http://100.126.74.55:5000",
      "http://localhost:5000",
      "http://100.118.172.21:3000",
      "http://100.114.9.93:3000",
      "http://localhost:5000",
      "http://169.254.83.107:3000",
      "https://digious-crm.vercel.app"
    ];

    // Add environment-specific origins from .env
    const envOrigins = process.env.CORS_ORIGINS
      ? process.env.CORS_ORIGINS.split(",").map((origin) => origin.trim())
      : [];

    const allAllowedOrigins = [...allowedOrigins, ...envOrigins];

    // In development, log the origin for debugging. In production, avoid printing origins or allowlist to logs.
    if (process.env.NODE_ENV === "development") {
      console.debug("🔐 CORS Check - Origin:", origin);
    }

    // Allow requests with no origin (like mobile apps or curl requests)
    // Also allow any origin that matches our allowlist
    if (!origin || allAllowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      if (process.env.NODE_ENV === "development") {
        console.error("❌ CORS Blocked - Origin not in allowlist:", origin);
      } else {
        // Keep production logs minimal to avoid exposing sensitive configuration
        console.error("❌ CORS Blocked - Origin not allowed");
      }
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 86400, // 24 hours
};

app.use(cors(corsOptions));

// ── Request Timeout Middleware ──────────────────────────────────────────
// Prevents requests from hanging forever if a DB query or operation stalls.
// Each request gets 30 seconds to complete; after that, the client gets a 
// 408 timeout response and the connection is freed.
app.use((req, res, next) => {
  // 30s timeout for normal requests, 120s for file uploads
  const isUpload = req.headers['content-type']?.includes('multipart') || 
                   req.headers['content-type']?.includes('base64');
  const timeout = isUpload ? 120000 : 30000;
  
  req.setTimeout(timeout, () => {
    if (!res.headersSent) {
      console.warn(`⏰ Request timeout (${timeout/1000}s): ${req.method} ${req.originalUrl}`);
      res.status(408).json({
        success: false,
        message: 'Request timeout - please try again'
      });
    }
  });
  
  res.setTimeout(timeout, () => {
    if (!res.headersSent) {
      console.warn(`⏰ Response timeout (${timeout/1000}s): ${req.method} ${req.originalUrl}`);
      res.status(408).json({
        success: false,
        message: 'Response timeout - please try again'
      });
    }
  });
  
  next();
});

// Serve static files for uploads
app.use("/uploads", express.static("uploads"));
console.log("✅ Static file serving enabled for /uploads directory");

// Test route
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: getPakistanISO(),
  });
});

// Routes
const onboardingRoutes = require('./routes/onboarding');
const authRoutes = require('./routes/auth');
const userSystemInfoRoutes = require('./routes/userSystemInfo');
const attendanceRoutes = require('./routes/attendance');
const companyCalendarRoutes = require('./routes/companyCalendarRoutes');
const rulesRoutes = require('./routes/rules');
const activitiesRoutes = require('./routes/activities');
const employeeProfileRoutes = require('./routes/employeeProfile');
const leavesRoutes = require('./routes/leavesRoutes');
const applicationsRoutes = require('./routes/applicationsRoutes');
const checkoutMissingRoutes = require('./routes/checkoutMissing');
const adjustmentRoutes = require('./routes/adjustmentRoutes');
const payrollRoutes = require('./routes/payrollRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const salesRoutes = require('./routes/salesRoutes');
const salesTargetRoutes = require('./routes/salesTargetRoutes');
const customerRoutes = require('./routes/customerRoutes');
const advanceRoutes = require('./routes/advanceRoutes');
const attendanceCorrectionRoutes = require('./routes/attendanceCorrectionRoutes');
const managedLeaveRoutes = require('./routes/managedLeaveRoutes');
const memoRoutes = require('./routes/memoRoutes');
const invoiceRoutes = require('./routes/invoiceRoutes');
const clientRoutes = require('./routes/clientRoutes');
const zkTimeRoutes = require('./routes/zkTimeRoutes');
const passcodeRoutes = require('./routes/passcodeRoutes');
const chatRoutes = require('./routes/chatRoutes');
const paymentTypes = require('./routes/paymentTypeRoutes');
const salesTiersRoutes = require('./routes/salesTiers');
const desktopMonitorRoutes = require('./routes/desktopMonitor');
const settingsRoutes = require('./routes/settingsRoutes');
const roleRoutes = require('./routes/roleRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const { notificationMiddleware, startBirthdayNotifications } = require('./services/notificationRules');
const { cleanupExpiredDesktopScreenshots } = require('./services/desktopMonitorRetention');
const { getAttendancePolicy } = require('./utils/attendancePolicy');
const { getCompanySettings } = require('./utils/companySettings');

// Watches successful changes and notifies the people affected; must stay above the routes.
app.use(notificationMiddleware(`/api/${process.env.API_VERSION}`));
app.use(`/api/${process.env.API_VERSION}/notifications`, require('./routes/notificationRoutes'));
app.use(`/api/${process.env.API_VERSION}`, onboardingRoutes);
app.use(`/api/${process.env.API_VERSION}/auth`, authRoutes);
app.use(`/api/${process.env.API_VERSION}/system-info`, userSystemInfoRoutes);
app.use(`/api/${process.env.API_VERSION}/attendance`, attendanceRoutes);
app.use(`/api/${process.env.API_VERSION}/company-calendar`, companyCalendarRoutes);
app.use(`/api/${process.env.API_VERSION}/activities`, activitiesRoutes);
app.use(`/api/${process.env.API_VERSION}/desktop-monitor`, desktopMonitorRoutes);

const monitorRetentionJob = async () => {
  try {
    await cleanupExpiredDesktopScreenshots();
  } catch (error) {
    console.error('Desktop screenshot retention cleanup failed:', error);
  }
};
monitorRetentionJob();
schedule.scheduleJob('0 * * * *', monitorRetentionJob);
app.use(`/api/${process.env.API_VERSION}/rules`, rulesRoutes);
app.use(`/api/${process.env.API_VERSION}/employees`, employeeProfileRoutes);
app.use(`/api/${process.env.API_VERSION}/leaves`, leavesRoutes);
app.use(`/api/${process.env.API_VERSION}/applications`, applicationsRoutes);
app.use(
  `/api/${process.env.API_VERSION}/checkout-missing`,
  checkoutMissingRoutes,
);
app.use(`/api/${process.env.API_VERSION}/adjustments`, adjustmentRoutes);
app.use(`/api/${process.env.API_VERSION}/payroll`, payrollRoutes);
app.use(`/api/${process.env.API_VERSION}/expenses`, expenseRoutes);
app.use(`/api/${process.env.API_VERSION}/sales`, salesRoutes);
app.use(`/api/${process.env.API_VERSION}/sales-targets`, salesTargetRoutes);
app.use(`/api/${process.env.API_VERSION}/customers`, customerRoutes);
app.use(`/api/${process.env.API_VERSION}/advances`, advanceRoutes);
app.use(`/api/${process.env.API_VERSION}/attendance-corrections`, attendanceCorrectionRoutes);
app.use(`/api/${process.env.API_VERSION}/managed-leaves`, managedLeaveRoutes);
app.use(`/api/${process.env.API_VERSION}/memos`, memoRoutes);
app.use(`/api/${process.env.API_VERSION}/invoices`, invoiceRoutes);
app.use(`/api/${process.env.API_VERSION}/clients`, clientRoutes);
app.use(`/api/${process.env.API_VERSION}/zkTime`, zkTimeRoutes);
app.use(`/api/${process.env.API_VERSION}/passcode`, passcodeRoutes);
app.use(`/api/${process.env.API_VERSION}/chat`, chatRoutes);
app.use(`/api/${process.env.API_VERSION}/types`, paymentTypes);
app.use(`/api/${process.env.API_VERSION}/sales-tiers`, salesTiersRoutes);
app.use(`/api/${process.env.API_VERSION}/settings`, settingsRoutes);
app.use(`/api/${process.env.API_VERSION}/roles`, roleRoutes);
app.use(`/api/${process.env.API_VERSION}/me`, require('./routes/meRoutes'));
app.use(`/api/${process.env.API_VERSION}/announcements`, announcementRoutes);

// Warm settings caches (Phase 0 + 1)
getCompanySettings().catch((err) => {
  console.warn('⚠️ company settings warm-up skipped:', err.message);
});
getAttendancePolicy().catch((err) => {
  console.warn('⚠️ attendance policy warm-up skipped:', err.message);
});


// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error("Error:", err);

  // Handle large payloads from body-parser
  if (err && (err.type === "entity.too.large" || err.status === 413)) {
    return res.status(413).json({
      success: false,
      message:
        "Payload too large. The server limits request body size — upload smaller files or use multipart upload.",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }

  res.status(500).json({
    success: false,
    message: "Internal server error",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

const PORT = process.env.PORT || 5000;

// ============================================================
// STARTUP FUNCTIONS
// ============================================================
// Auto-mark absent employees on server start
// Finds all employees missing from employee_attendance and creates absence records
// ============================================================
async function autoMarkAbsentOnStartup() {
  let connection;
  try {
    console.log("\n🔍 AUTO-MARKING ABSENT EMPLOYEES ON SERVER START...");

    const connection = await pool.getConnection();

    // Get today's date and yesterday's date
    const today = getPakistanDateString();
    const yesterday = new Date(getPakistanDate());
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;

    // Process both yesterday and today (in case server was down yesterday)
    const datesToProcess = [yesterdayStr, today];
    let totalCreated = 0;

    for (const dateToProcess of datesToProcess) {
      console.log(`\n📅 Processing date: ${dateToProcess}`);
      const calendarEntries = await getCompanyCalendarEntries(
        dateToProcess,
        dateToProcess,
        connection,
      );
      const calendarType = calendarEntries[0]?.type;
      if (
        calendarType === "holiday" ||
        (calendarType !== "working" && isWeekendDate(dateToProcess))
      ) {
        console.log(`   ⏭️  Skipping scheduled day off: ${dateToProcess}`);
        continue;
      }

      // Get all active employees
      const [allEmployees] = await connection.query(
        `SELECT id, employee_id, name, email, department FROM employee_onboarding WHERE status = 'Active'`,
      );

      // Get employees who checked in on this date
      const [checkedInDate] = await connection.query(
        `SELECT DISTINCT employee_id FROM employee_attendance WHERE attendance_date = ?`,
        [dateToProcess],
      );

      const checkedInIds = new Set(checkedInDate.map((e) => e.employee_id));

      // Find employees who haven't checked in
      const absentEmployees = allEmployees.filter(
        (emp) => !checkedInIds.has(emp.id),
      );

      console.log(
        `Checked in: ${checkedInIds.size}, Absent: ${absentEmployees.length}`,
      );

      // Auto-mark absent employees
      if (absentEmployees.length > 0) {
        for (const emp of absentEmployees) {
          try {
            // Check if absent record already exists
            const [existingAbsent] = await connection.query(
              `SELECT id FROM employee_absent WHERE employee_id = ? AND absent_date = ?`,
              [emp.id, dateToProcess],
            );

            if (existingAbsent.length === 0) {
              // Create absence record
              await connection.query(
                `INSERT INTO employee_absent
                (employee_id, email, name, absent_date, reason_type, reason, is_approved, remarks, created_at, updated_at)
                VALUES (?, ?, ?, ?, 'No Check-in', 'Auto-generated on server start: Employee did not check in', 0, 'System auto-marked', NOW(), NOW())`,
                [emp.id, emp.email, emp.name, dateToProcess],
              );
              totalCreated++;
            }
          } catch (err) {
            console.error(
              `   ⚠️ Error marking employee ${emp.id} as absent:`,
              err.message,
            );
          }
        }
      }
    }

    connection.release();

    console.log(
      `\n✅ AUTO-MARKING COMPLETE: ${totalCreated} absence records created`,
    );
  } catch (error) {
    console.error("❌ Auto-mark absent startup error:", error);
  }
}

// ============================================================
// Remove conflicting absence records when attendance exists
// This cleans up any employee_absent records where the employee actually checked in
// ============================================================
async function removeAbsenceWhenAttendanceExists() {
  let connection;
  try {
    console.log("\n🧹 CLEANING UP CONFLICTING ABSENCE RECORDS...");

    const connection = await pool.getConnection();

    // Find all absence records that have matching attendance records
    const [conflicting] = await connection.query(
      `SELECT DISTINCT ea.id, ea.employee_id, ea.email, ea.name, ea.absent_date
       FROM employee_absent ea
       INNER JOIN employee_attendance et ON ea.employee_id = et.employee_id AND ea.absent_date = et.attendance_date`,
    );

    if (conflicting.length > 0) {
      console.log(
        `   Found ${conflicting.length} conflicting records to remove`,
      );

      for (const record of conflicting) {
        try {
          await connection.query(`DELETE FROM employee_absent WHERE id = ?`, [
            record.id,
          ]);
          console.log(
            `   ✅ Removed: ${record.name} (${record.email}) from ${record.absent_date}`,
          );
        } catch (err) {
          console.error(
            `   ⚠️ Error removing record ID ${record.id}:`,
            err.message,
          );
        }
      }
    } else {
      console.log(
        `   ✅ No conflicting records found - all absence records are valid`,
      );
    }

    connection.release();
    console.log(`\n✅ CLEANUP COMPLETE`);
  } catch (error) {
    console.error("❌ Error cleaning up absence records:", error);
  }
}

// ============================================================
// SCHEDULED JOBS
// ============================================================
// Auto-checkout job: Runs daily at 9:00 AM Pakistan Time
// This automatically completes check-out for any employees who
// haven't manually checked out before the 9 AM deadline
// ============================================================
const attendanceController = require("./routes/controllers/attendanceController");
const checkoutMissingController = require("./routes/controllers/checkoutMissingController");

// AUTO-CHECKOUT DISABLED:
// The 9:00 AM automatic checkout trigger has been turned off.
// If you want to re-enable later, restore these schedule blocks.
// Schedule auto-checkout for 9:00 AM every day (Pakistan timezone)
// Using RecurrenceRule with explicit timezone to ensure correct firing
// const autoCheckoutRule = new schedule.RecurrenceRule();
// autoCheckoutRule.hour = 9;
// autoCheckoutRule.minute = 0;
// autoCheckoutRule.tz = 'Asia/Karachi';
// const autoCheckoutJob = schedule.scheduleJob(autoCheckoutRule, async () => {
//   console.log('\n⏰ SCHEDULED JOB: Auto-checkout triggered at 9:00 AM');
//   try {
//     const result = await attendanceController.autoCheckoutExpiredSessions(
//       null,
//       null,
//     );
//     if (result.success) {
//       console.log(
//         `✅ Scheduled auto-checkout completed: ${result.processedCount} records processed`,
//       );
//     } else {
//       console.error("❌ Scheduled auto-checkout failed:", result.error);
//     }
//   } catch (error) {
//     console.error("❌ Scheduled auto-checkout error:", error);
//   }
// });

// AUTO-CHECKOUT MISSING DETECTION DISABLED:
// This job used to run at 9:01 AM after the auto-checkout job.
// const checkoutMissingRule = new schedule.RecurrenceRule();
// checkoutMissingRule.hour = 9;
// checkoutMissingRule.minute = 1;
// checkoutMissingRule.tz = 'Asia/Karachi';
// const checkoutMissingJob = schedule.scheduleJob(checkoutMissingRule, async () => {
//   console.log('\n⏰ SCHEDULED JOB: Checkout missing detection triggered at 9:01 AM');
//   let connection;
//   try {
//     const connection = await pool.getConnection();
//
//     // Call the stored procedure
//     const [results] = await connection.query("CALL ProcessMissingCheckouts()");
//     const summary = results[0][0];
//
//     console.log(
//       `✅ Scheduled checkout missing detection completed: ${summary.records_moved} records moved`,
//     );
//
//     connection.release();
//   } catch (error) {
//     console.error("❌ Scheduled checkout missing detection error:", error);
//   }
// });

// Schedule daily auto-mark absent at 11:59 PM Pakistan Time
const dailyAbsentRule = new schedule.RecurrenceRule();
dailyAbsentRule.hour = 23;
dailyAbsentRule.minute = 59;
dailyAbsentRule.tz = 'Asia/Karachi';

console.log('📅 Scheduled Jobs initialized (Asia/Karachi timezone):');
console.log('   • Auto-checkout DISABLED (jobs commented)');
console.log('   • Checkout missing detection DISABLED (jobs commented)');

const os = require("os");

const getLocalIP = () => {
  const interfaces = os.networkInterfaces();
  for (let name of Object.keys(interfaces)) {
    for (let iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "localhost";
};

const localIP = getLocalIP();

// ✅ CRITICAL: Replace app.listen with server.listen (ONLY THIS CHANGE)
// This is the only change that affects how your server starts
// Everything else (routes, middleware, CORS) works exactly the same
server.listen(PORT, "0.0.0.0", async () => {
  console.log(`
╔════════════════════════════════════════╗
║   Digious CRM Backend Server Started   ║
║   🚀 Local: http://localhost:${PORT}    ║
║   🌐 Network: http://${localIP}:${PORT} ║
║   📊 Environment: ${process.env.NODE_ENV} ║
║   📡 Socket.IO: Ready for connections  ║
╚════════════════════════════════════════╝
  `);

  startBirthdayNotifications();

  // Restart used leave when a new leave year begins
  require('./utils/leaveYear').startLeaveRollover();

  // Run auto-mark absent on startup (with a small delay to ensure DB is ready)
  setTimeout(() => {
    autoMarkAbsentOnStartup();
  }, 2000);

  // Run cleanup of conflicting absence records (after auto-marking completes)
  setTimeout(() => {
    removeAbsenceWhenAttendanceExists();
  }, 5000);

  // AUTO-CHECKOUT STARTUP CATCH-UP DISABLED:
  // This block used to run the 9:00 AM auto-checkout on server startup if the time was already past 9 AM.
  // It has been disabled to prevent automatic checkouts from firing when the backend restarts.
  // setTimeout(async () => {
  //   try {
  //     const pkNow = getPakistanDate();
  //     const pkHour = pkNow.getHours();
  //     const pkMin = pkNow.getMinutes();
  //     if (pkHour >= 9) {
  //       console.log(`\n⏰ STARTUP: Current PKT time ${pkHour}:${String(pkMin).padStart(2, '0')} is past 9 AM — running auto-checkout catch-up (last 7 days)...`);
  //       const result = await attendanceController.autoCheckoutExpiredSessions(null, null);
  //       if (result.success) {
  //         console.log(`✅ Startup auto-checkout completed: ${result.processedCount} records processed`);
  //       } else {
  //         console.log(`ℹ️ Startup auto-checkout: ${result.reason || result.error || 'no records'}`);
  //       }
  //     } else {
  //       console.log(`ℹ️ STARTUP: Current PKT hour is ${pkHour}:${String(pkMin).padStart(2, '0')} (before 9 AM) — skipping auto-checkout`);
  //     }
  //   } catch (err) {
  //     console.error('❌ Startup auto-checkout error:', err.message);
  //   }
  // }, 3000);

  // Schedule daily auto-mark absent job
  // Runs every day at 11:59 PM Pakistan Time to mark employees who didn't check in during the day
  const dailySchedule = schedule.scheduleJob(dailyAbsentRule, async () => {
    console.log('\n📅 SCHEDULED DAILY AUTO-MARK ABSENT JOB RUNNING...');
    try {
      const connection = await pool.getConnection();
      const today = getPakistanDateString();

      console.log(`🔍 Processing date: ${today}`);
      const calendarEntries = await getCompanyCalendarEntries(
        today,
        today,
        connection,
      );
      const calendarType = calendarEntries[0]?.type;
      if (
        calendarType === "holiday" ||
        (calendarType !== "working" && isWeekendDate(today))
      ) {
        console.log(`⏭️ Skipping scheduled day off: ${today}`);
        connection.release();
        return;
      }

      // Get all active employees
      const [allEmployees] = await connection.query(
        `SELECT id, employee_id, name, email FROM employee_onboarding WHERE status = 'Active'`,
      );

      // Get employees who checked in today
      const [checkedInToday] = await connection.query(
        `SELECT DISTINCT employee_id FROM employee_attendance WHERE attendance_date = ?`,
        [today],
      );

      const checkedInIds = new Set(checkedInToday.map((e) => e.employee_id));
      const absentEmployees = allEmployees.filter(
        (emp) => !checkedInIds.has(emp.id),
      );

      console.log(
        `   ✅ Checked in: ${checkedInIds.size}, ❌ Absent: ${absentEmployees.length}`,
      );

      if (absentEmployees.length > 0) {
        let createdCount = 0;
        for (const emp of absentEmployees) {
          try {
            const [existingAbsent] = await connection.query(
              `SELECT id FROM employee_absent WHERE employee_id = ? AND absent_date = ?`,
              [emp.id, today],
            );

            if (existingAbsent.length === 0) {
              await connection.query(
                `INSERT INTO employee_absent 
                (employee_id, email, name, absent_date, reason_type, reason, is_approved, remarks, created_at, updated_at)
                VALUES (?, ?, ?, ?, 'No Check-in', 'Auto-generated by daily scheduler: Employee did not check in', 0, 'System auto-marked', NOW(), NOW())`,
                [emp.id, emp.email, emp.name, today],
              );
              createdCount++;
            }
          } catch (err) {
            console.error(
              `   ⚠️ Error marking employee ${emp.id} as absent:`,
              err.message,
            );
          }
        }
        console.log(
          `✅ SCHEDULED JOB COMPLETE: ${createdCount} absence records created for ${today}`,
        );
      } else {
        console.log(
          `✅ SCHEDULED JOB COMPLETE: All employees checked in for ${today}`,
        );
      }

      connection.release();
    } catch (err) {
      console.error("❌ Error in scheduled auto-mark absent job:", err.message);
    }
  });

  console.log(
    "✅ Daily auto-mark absent job scheduled (runs at 11:59 PM Pakistan Time)",
  );
});
