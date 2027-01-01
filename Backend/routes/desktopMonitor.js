const express = require('express');
const multer = require('multer');
const { randomUUID } = require('crypto');
const fs = require('fs/promises');
const path = require('path');
const pool = require('../config/database');
const authMiddleware = require('../middleware/auth');
const { hrDelegate } = require('../middleware/permissions');
const { getPakistanMySQLDateTime } = require('../utils/timezone');

const router = express.Router();
const screenshotDirectory = path.join(__dirname, '../private_uploads/desktop-monitor');
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (file.mimetype !== 'image/jpeg') {
      return callback(null, false);
    }
    callback(null, true);
  },
});

function parseScreenshot(req, res, next) {
  upload.single('screenshot')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      return res.status(status).json({
        success: false,
        message: status === 413 ? 'Screenshot exceeds the 2 MB limit' : 'Invalid screenshot upload',
      });
    }
    console.error('Desktop monitoring screenshot upload parsing failed:', error);
    return res.status(500).json({ success: false, message: 'Could not process screenshot upload' });
  });
}

const getEmployeeId = (req) => req.user && req.user.employeeId;
const isPrivileged = (req) => ['admin', 'hr', 'super admin', 'superadmin'].includes(
  String(req.user && req.user.role || '').trim().toLowerCase(),
);
const canViewOtherEmployees = (req) => isPrivileged(req)
  || String(req.user && req.user.designation || '').trim().toLowerCase() === 'operations manager';
const isValidDateOnly = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

async function findOwnedSession(sessionId, employeeId) {
  const [rows] = await pool.query(
    `SELECT id FROM desktop_monitor_sessions
     WHERE id = ? AND employee_id = ? AND ended_at IS NULL LIMIT 1`,
    [sessionId, employeeId],
  );
  return rows[0] || null;
}

async function isEmployeeUnavailableForMonitoring(employeeId) {
  const [breakRows] = await pool.query(
    `SELECT 1
       FROM employee_attendance a
       JOIN employee_breaks b ON b.attendance_id = a.id
      WHERE a.employee_id = ?
        AND a.check_out_time IS NULL
        AND b.break_end_time IS NULL
      LIMIT 1`,
    [String(employeeId)],
  );
  if (breakRows.length) return { unavailable: true, reason: 'break' };

  const [checkoutRows] = await pool.query(
    `SELECT id
       FROM employee_attendance
      WHERE employee_id = ? AND check_out_time IS NULL
      ORDER BY attendance_date DESC, id DESC
      LIMIT 1`,
    [String(employeeId)],
  );
  return checkoutRows.length
    ? { unavailable: false, reason: null, attendanceId: checkoutRows[0].id }
    : { unavailable: true, reason: 'checked-out' };
}

router.use(authMiddleware, hrDelegate);

router.post('/sessions', async (req, res) => {
  const employeeId = getEmployeeId(req);
  const consentVersion = req.body && req.body.consentVersion;
  if (!employeeId) {
    return res.status(403).json({ success: false, message: 'Employee identity is required' });
  }
  if (consentVersion !== 'desktop-monitor-v2') {
    return res.status(400).json({ success: false, message: 'Explicit monitoring consent is required' });
  }

  const sessionId = randomUUID();
  try {
    await pool.query(
      `INSERT INTO desktop_monitor_sessions (id, employee_id, consent_version)
       VALUES (?, ?, ?)`,
      [sessionId, String(employeeId), consentVersion],
    );
    return res.status(201).json({ success: true, data: { sessionId } });
  } catch (error) {
    console.error('Desktop monitoring session start failed:', error);
    return res.status(500).json({ success: false, message: 'Could not start monitoring session' });
  }
});

router.post('/sessions/:sessionId/stop', async (req, res) => {
  const employeeId = getEmployeeId(req);
  const reason = req.body && req.body.reason || 'disconnected';
  if (!employeeId) {
    return res.status(403).json({ success: false, message: 'Employee identity is required' });
  }
  if (!['paused', 'disconnected', 'break', 'checked-out'].includes(reason)) {
    return res.status(400).json({ success: false, message: 'Invalid monitoring session end reason' });
  }
  try {
    const [result] = await pool.query(
      `UPDATE desktop_monitor_sessions
       SET ended_at = CURRENT_TIMESTAMP, ended_reason = ?
       WHERE id = ? AND employee_id = ? AND ended_at IS NULL`,
      [reason, req.params.sessionId, String(employeeId)],
    );
    if (!result.affectedRows) {
      const [rows] = await pool.query(
        `SELECT id FROM desktop_monitor_sessions
         WHERE id = ? AND employee_id = ? LIMIT 1`,
        [req.params.sessionId, String(employeeId)],
      );
      if (!rows.length) {
        return res.status(404).json({ success: false, message: 'Monitoring session not found' });
      }
    }
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Desktop monitoring session stop failed:', error);
    return res.status(500).json({ success: false, message: 'Could not stop monitoring session' });
  }
});

router.post('/sessions/:sessionId/heartbeat', async (req, res) => {
  const employeeId = getEmployeeId(req);
  if (!employeeId) {
    return res.status(403).json({ success: false, message: 'Employee identity is required' });
  }
  try {
    const [result] = await pool.query(
      `UPDATE desktop_monitor_sessions SET last_seen_at = CURRENT_TIMESTAMP
       WHERE id = ? AND employee_id = ? AND ended_at IS NULL`,
      [req.params.sessionId, String(employeeId)],
    );
    if (!result.affectedRows) {
      return res.status(404).json({ success: false, message: 'Active monitoring session not found' });
    }
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Desktop monitoring session heartbeat failed:', error);
    return res.status(500).json({ success: false, message: 'Could not update monitoring session status' });
  }
});

router.post('/sessions/disconnect', async (req, res) => {
  const employeeId = getEmployeeId(req);
  if (!employeeId) {
    return res.status(403).json({ success: false, message: 'Employee identity is required' });
  }
  try {
    await pool.query(
      `UPDATE desktop_monitor_sessions SET ended_reason = 'disconnected'
       WHERE employee_id = ? AND ended_at IS NOT NULL
       ORDER BY started_at DESC LIMIT 1`,
      [String(employeeId)],
    );
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error('Desktop monitoring disconnect status update failed:', error);
    return res.status(500).json({ success: false, message: 'Could not update monitoring status' });
  }
});

router.post('/sessions/:sessionId/events', async (req, res) => {
  const employeeId = getEmployeeId(req);
  const { eventType, idleSeconds } = req.body || {};
  if (!employeeId) {
    return res.status(403).json({ success: false, message: 'Employee identity is required' });
  }
  if (!['idle_started', 'idle_ended'].includes(eventType)) {
    return res.status(400).json({ success: false, message: 'Invalid monitoring event type' });
  }
  if (idleSeconds !== undefined && (!Number.isInteger(idleSeconds) || idleSeconds < 0 || idleSeconds > 86400)) {
    return res.status(400).json({ success: false, message: 'Invalid idle duration' });
  }

  try {
    if (!await findOwnedSession(req.params.sessionId, String(employeeId))) {
      return res.status(404).json({ success: false, message: 'Active monitoring session not found' });
    }
    const availability = await isEmployeeUnavailableForMonitoring(String(employeeId));
    if (availability.unavailable) {
      return res.status(409).json({
        success: false,
        message: availability.reason === 'break'
          ? 'Desktop monitoring is paused during breaks'
          : 'Desktop monitoring is unavailable while checked out',
      });
    }
    await pool.query(
      `INSERT INTO desktop_monitor_events (session_id, employee_id, attendance_id, event_type, idle_seconds)
       VALUES (?, ?, ?, ?, ?)`,
      [req.params.sessionId, String(employeeId), availability.attendanceId, eventType, idleSeconds ?? null],
    );
    return res.status(201).json({ success: true });
  } catch (error) {
    console.error('Desktop monitoring event record failed:', error);
    return res.status(500).json({ success: false, message: 'Could not record monitoring event' });
  }
});

router.post('/sessions/:sessionId/screenshots', parseScreenshot, async (req, res) => {
  const employeeId = getEmployeeId(req);
  if (!employeeId) {
    return res.status(403).json({ success: false, message: 'Employee identity is required' });
  }
  if (
    !req.file
    || req.file.mimetype !== 'image/jpeg'
    || req.file.buffer.length < 3
    || req.file.buffer[0] !== 0xff
    || req.file.buffer[1] !== 0xd8
    || req.file.buffer[2] !== 0xff
  ) {
    return res.status(400).json({ success: false, message: 'A JPEG screenshot is required' });
  }

  try {
    if (!await findOwnedSession(req.params.sessionId, String(employeeId))) {
      return res.status(404).json({ success: false, message: 'Active monitoring session not found' });
    }
    const availability = await isEmployeeUnavailableForMonitoring(String(employeeId));
    if (availability.unavailable) {
      return res.status(409).json({
        success: false,
        message: availability.reason === 'break'
          ? 'Desktop monitoring is paused during breaks'
          : 'Desktop monitoring is unavailable while checked out',
      });
    }

    await fs.mkdir(screenshotDirectory, { recursive: true });
    const storedName = randomUUID();
    const filePath = path.join(screenshotDirectory, `${storedName}.jpg`);
    await fs.writeFile(filePath, req.file.buffer, { flag: 'wx', mode: 0o600 });

    try {
      const [result] = await pool.query(
        `INSERT INTO desktop_monitor_screenshots
         (session_id, employee_id, attendance_id, stored_name, mime_type, file_size)
         VALUES (?, ?, ?, ?, 'image/jpeg', ?)`,
        [req.params.sessionId, String(employeeId), availability.attendanceId, storedName, req.file.size],
      );
      return res.status(201).json({
        success: true,
        data: { id: result.insertId, capturedAt: new Date().toISOString() },
      });
    } catch (error) {
      await fs.unlink(filePath);
      throw error;
    }
  } catch (error) {
    console.error('Desktop monitoring screenshot save failed:', error);
    return res.status(500).json({ success: false, message: 'Could not save screenshot' });
  }
});

router.get('/employees', async (req, res) => {
  if (!canViewOtherEmployees(req)) {
    return res.status(403).json({ success: false, message: 'Monitoring access is required' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT employee.id AS employeeId, employee.employee_id AS employeeCode,
              employee.name, employee.department, employee.status,
              employee.profile_photo AS profilePhoto,
              EXISTS (
                SELECT 1
                FROM desktop_monitor_sessions AS monitoring_session
                WHERE monitoring_session.employee_id COLLATE utf8mb4_unicode_ci
                      = CAST(employee.id AS CHAR) COLLATE utf8mb4_unicode_ci
                  AND monitoring_session.ended_at IS NULL
                  AND monitoring_session.last_seen_at >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 45 SECOND)
              ) AS isWorking,
              COALESCE((
                SELECT CASE
                  WHEN EXISTS (
                    SELECT 1
                    FROM employee_attendance AS attendance
                    JOIN employee_breaks AS active_break
                      ON active_break.attendance_id = attendance.id
                    WHERE attendance.employee_id = employee.id
                      AND attendance.check_out_time IS NULL
                      AND active_break.break_end_time IS NULL
                  ) THEN 'break'
                  WHEN latest_session.ended_at IS NULL
                    AND latest_session.last_seen_at >= DATE_SUB(CURRENT_TIMESTAMP, INTERVAL 45 SECOND)
                    THEN COALESCE((
                      SELECT CASE
                        WHEN latest_event.event_type = 'idle_started' THEN 'idle'
                        ELSE 'working'
                      END
                      FROM desktop_monitor_events AS latest_event
                      WHERE latest_event.session_id = latest_session.id
                      ORDER BY latest_event.occurred_at DESC, latest_event.id DESC
                      LIMIT 1
                    ), 'working')
                  WHEN latest_session.ended_at IS NULL THEN 'disconnected'
                  WHEN latest_session.ended_reason = 'break' THEN 'break'
                  WHEN latest_session.ended_reason = 'checked-out' THEN 'checked-out'
                  WHEN latest_session.ended_reason = 'paused' THEN 'paused'
                  ELSE 'disconnected'
                END
                FROM desktop_monitor_sessions AS latest_session
                WHERE latest_session.employee_id COLLATE utf8mb4_unicode_ci
                      = CAST(employee.id AS CHAR) COLLATE utf8mb4_unicode_ci
                ORDER BY latest_session.started_at DESC
                LIMIT 1
              ), 'disconnected') AS monitoringStatus
       FROM employee_onboarding AS employee
       WHERE LOWER(TRIM(employee.status)) = 'active'
       ORDER BY employee.name ASC`,
    );
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Desktop monitoring employee list failed:', error);
    return res.status(500).json({ success: false, message: 'Could not load monitoring employees' });
  }
});

router.get('/screenshots', async (req, res) => {
  const employeeId = getEmployeeId(req);
  if (!employeeId && !req.query.employeeId) {
    return res.status(403).json({ success: false, message: 'Employee identity is required' });
  }
  const requestedEmployeeId = req.query.employeeId;
  if (requestedEmployeeId && !canViewOtherEmployees(req)) {
    return res.status(403).json({ success: false, message: 'Monitoring access is required' });
  }
  const targetEmployeeId = canViewOtherEmployees(req) && requestedEmployeeId
    ? String(requestedEmployeeId)
    : String(employeeId);
  if (targetEmployeeId === 'undefined') {
    return res.status(400).json({ success: false, message: 'Employee ID is required' });
  }

  try {
    const [rows] = await pool.query(
      `SELECT id, employee_id AS employeeId, captured_at AS capturedAt, file_size AS fileSize
       FROM desktop_monitor_screenshots
       WHERE employee_id = ?
       ORDER BY captured_at DESC LIMIT 200`,
      [targetEmployeeId],
    );
    return res.status(200).json({ success: true, data: rows });
  } catch (error) {
    console.error('Desktop monitoring screenshot list failed:', error);
    return res.status(500).json({ success: false, message: 'Could not load screenshots' });
  }
});

router.get('/employees/:employeeId/activity', async (req, res) => {
  if (!canViewOtherEmployees(req)) {
    return res.status(403).json({ success: false, message: 'Monitoring access is required' });
  }

  const targetEmployeeId = String(req.params.employeeId || '').trim();
  if (!targetEmployeeId || targetEmployeeId.length > 64) {
    return res.status(400).json({ success: false, message: 'Invalid employee ID' });
  }
  const { from, to } = req.query;
  const hasDateRange = from !== undefined || to !== undefined;
  if (hasDateRange && (
    !isValidDateOnly(from)
    || !isValidDateOnly(to)
    || from > to
  )) {
    return res.status(400).json({ success: false, message: 'A valid date range is required' });
  }

  const screenshotDateFilter = hasDateRange
    ? ` AND ((screenshot.attendance_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM employee_attendance AS linked_attendance
          WHERE linked_attendance.id = screenshot.attendance_id
            AND linked_attendance.employee_id = screenshot.employee_id
            AND linked_attendance.attendance_date BETWEEN ? AND ?
        )) OR (screenshot.attendance_id IS NULL
          AND screenshot.captured_at >= ? AND screenshot.captured_at < DATE_ADD(?, INTERVAL 1 DAY)))`
    : '';
  const idleDateFilter = hasDateRange
    ? ` AND ((event.attendance_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM employee_attendance AS linked_attendance
          WHERE linked_attendance.id = event.attendance_id
            AND linked_attendance.employee_id = event.employee_id
            AND linked_attendance.attendance_date BETWEEN ? AND ?
        )) OR (event.attendance_id IS NULL
          AND event.occurred_at >= ? AND event.occurred_at < DATE_ADD(?, INTERVAL 1 DAY)))`
    : '';
  const attendanceDateFilter = hasDateRange
    ? ' AND attendance_date >= ? AND attendance_date <= ?'
    : '';
  const screenshotParams = hasDateRange
    ? [targetEmployeeId, from, to, from, to]
    : [targetEmployeeId];
  const idleParams = hasDateRange
    ? [targetEmployeeId, from, to, from, to]
    : [targetEmployeeId];
  const attendanceParams = hasDateRange
    ? [targetEmployeeId, from, to]
    : [targetEmployeeId];
  const screenshotLimit = hasDateRange ? '' : ' LIMIT 100';
  const idleLimit = hasDateRange ? '' : ' LIMIT 500';

  try {
    const [screenshots, idleEvents, idleTotals, attendanceTotals] = await Promise.all([
      pool.query(
        `SELECT screenshot.id, screenshot.captured_at AS capturedAt, screenshot.file_size AS fileSize
         FROM desktop_monitor_screenshots AS screenshot
         WHERE screenshot.employee_id = ?${screenshotDateFilter}
         ORDER BY screenshot.captured_at DESC${screenshotLimit}`,
        screenshotParams,
      ),
      pool.query(
        `SELECT event.id, event.idle_seconds AS idleSeconds, event.occurred_at AS occurredAt
         FROM desktop_monitor_events AS event
         WHERE event.employee_id = ? AND event.event_type = 'idle_ended' AND event.idle_seconds IS NOT NULL${idleDateFilter}
         ORDER BY event.occurred_at DESC${idleLimit}`,
        idleParams,
      ),
      pool.query(
        `SELECT COALESCE(SUM(event.idle_seconds), 0) AS totalIdleSeconds
         FROM desktop_monitor_events AS event
         WHERE event.employee_id = ? AND event.event_type = 'idle_ended' AND event.idle_seconds IS NOT NULL${idleDateFilter}`,
        idleParams,
      ),
      pool.query(
        `SELECT COALESCE(SUM(attendance.total_inactivity_minutes), 0) AS breakInactivityMinutes,
                COALESCE(SUM(
                  COALESCE(attendance.total_break_duration_minutes, 0) * 60
                  + CASE WHEN attendance.check_out_time IS NULL THEN COALESCE((
                    SELECT SUM(GREATEST(
                      0,
                      TIMESTAMPDIFF(SECOND, active_break.created_at, CURRENT_TIMESTAMP)
                    ))
                    FROM employee_breaks AS active_break
                    WHERE active_break.attendance_id = attendance.id
                      AND active_break.break_end_time IS NULL
                  ), 0) ELSE 0 END
                ), 0) AS breakDurationSeconds,
                COALESCE(SUM(
                  CASE
                    WHEN attendance.check_out_time IS NULL AND attendance.check_in_time IS NOT NULL
                      THEN GREATEST(
                        0,
                        TIMESTAMPDIFF(
                          SECOND,
                          TIMESTAMP(
                            CASE WHEN attendance.check_in_time < '06:00:00'
                              THEN DATE_ADD(attendance.attendance_date, INTERVAL 1 DAY)
                              ELSE attendance.attendance_date END,
                            attendance.check_in_time
                          ),
                          ?
                        )
                        - COALESCE(attendance.total_break_duration_minutes, 0) * 60
                        - COALESCE((
                          SELECT SUM(GREATEST(
                            0,
                            TIMESTAMPDIFF(SECOND, active_break.created_at, CURRENT_TIMESTAMP)
                          ))
                          FROM employee_breaks AS active_break
                          WHERE active_break.attendance_id = attendance.id
                            AND active_break.break_end_time IS NULL
                        ), 0)
                      )
                    WHEN attendance.gross_working_time_minutes > 0
                      THEN GREATEST(
                        0,
                        attendance.gross_working_time_minutes
                        - COALESCE(attendance.total_break_duration_minutes, 0)
                      ) * 60
                    WHEN attendance.net_working_time_minutes > 0
                      THEN attendance.net_working_time_minutes * 60
                    ELSE 0
                  END
                ), 0) AS workingAfterBreakSeconds
         FROM employee_attendance AS attendance
         WHERE attendance.employee_id = ?${attendanceDateFilter}`,
        [getPakistanMySQLDateTime(), ...attendanceParams],
      ),
    ]);

    const totalIdleSeconds = Number(idleTotals[0][0].totalIdleSeconds) || 0;
    const breakInactivityMinutes = Number(attendanceTotals[0][0].breakInactivityMinutes) || 0;
    const breakDurationSeconds = Number(attendanceTotals[0][0].breakDurationSeconds) || 0;
    const workingAfterBreakSeconds = Number(attendanceTotals[0][0].workingAfterBreakSeconds) || 0;

    return res.status(200).json({
      success: true,
      data: {
        screenshots: screenshots[0],
        idleEvents: idleEvents[0],
        totalIdleSeconds,
        breakInactivityMinutes,
        breakDurationSeconds,
        totalInactivitySeconds: totalIdleSeconds + breakDurationSeconds,
        productiveSeconds: Math.max(0, workingAfterBreakSeconds - totalIdleSeconds),
      },
    });
  } catch (error) {
    console.error('Desktop monitoring employee activity lookup failed:', error);
    return res.status(500).json({ success: false, message: 'Could not load employee monitoring activity' });
  }
});

router.get('/screenshots/:id/content', async (req, res) => {
  const employeeId = getEmployeeId(req);
  if (!employeeId && !canViewOtherEmployees(req)) {
    return res.status(403).json({ success: false, message: 'Employee identity is required' });
  }
  try {
    const [rows] = await pool.query(
      `SELECT employee_id, stored_name, mime_type
       FROM desktop_monitor_screenshots WHERE id = ? LIMIT 1`,
      [req.params.id],
    );
    const screenshot = rows[0];
    if (!screenshot || (
      String(screenshot.employee_id) !== String(employeeId) && !canViewOtherEmployees(req)
    )) {
      return res.status(404).json({ success: false, message: 'Screenshot not found' });
    }

    const filePath = path.join(screenshotDirectory, `${screenshot.stored_name}.jpg`);
    res.set({
      'Content-Type': screenshot.mime_type,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    return res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) {
        console.error('Desktop monitoring screenshot read failed:', error);
        res.status(error.statusCode === 404 ? 404 : 500).json({
          success: false,
          message: error.statusCode === 404 ? 'Screenshot file not found' : 'Could not load screenshot',
        });
      }
    });
  } catch (error) {
    console.error('Desktop monitoring screenshot lookup failed:', error);
    return res.status(500).json({ success: false, message: 'Could not load screenshot' });
  }
});

module.exports = router;
