const pool = require("../../config/database");
const { getPakistanDateString } = require("../../utils/timezone");
const {
  canManageAnnouncements,
  canAwardTo,
  celebratedDay,
  isBirthdayOn,
  ensureAnnouncementTables,
} = require("../../utils/announcements");

// Super Admin chat-identity rows live in employee_onboarding but are not employees.
const ACTIVE_EMPLOYEE = "status = 'Active' AND COALESCE(designation, '') <> 'Super Admin'";

const HR_DENIED = "HR staff awards can only be managed by Super Admin";

// The winner's current department decides, falling back to the one saved with the award.
const findWinner = async (id) => {
  const [[row]] = await pool.query(
    `SELECT w.employee_id, COALESCE(o.department, w.department) AS department
       FROM employee_of_month w
       LEFT JOIN employee_onboarding o ON o.id = w.employee_id
      WHERE w.id = ?`,
    [id],
  );
  return row && { employee_id: row.employee_id, id: row.employee_id, department: row.department };
};

const fail = (res, status, message) => res.status(status).json({ success: false, message });

const handle = (fn) => async (req, res) => {
  try {
    await ensureAnnouncementTables();
    await fn(req, res);
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return fail(res, 409, "That month already has an Employee of the Month. Edit it instead.");
    }
    console.error("announcements:", error);
    return fail(res, 500, "Could not process the announcement request");
  }
};

exports.requireManager = (req, res, next) =>
  canManageAnnouncements(req.user)
    ? next()
    : fail(res, 403, "Only HR or Super Admin can manage announcements");

// Only month and day leave the server, never the birth year.
const activeBirthdays = async () => {
  const [rows] = await pool.query(
    `SELECT id, name, department, designation, profile_photo,
            MONTH(dob) AS month, DAY(dob) AS day
       FROM employee_onboarding
      WHERE ${ACTIVE_EMPLOYEE} AND MONTH(dob) > 0
      ORDER BY DAY(dob), name`,
  );
  return rows;
};

exports.getAnnouncements = handle(async (req, res) => {
  const today = getPakistanDateString();
  const birthdays = await activeBirthdays();
  const [winners] = await pool.query(
    `SELECT w.id, w.month, w.employee_id, w.employee_name, w.department, w.designation,
            w.message, o.profile_photo, o.department AS current_department,
            w.updated_at >= NOW() - INTERVAL 30 DAY AS is_recent
       FROM employee_of_month w
       LEFT JOIN employee_onboarding o ON o.id = w.employee_id
      ORDER BY w.month DESC`,
  );
  const isMine = (id) => Number(id) === Number(req.user.employeeId);
  res.json({
    success: true,
    data: {
      today,
      canManage: canManageAnnouncements(req.user),
      birthdaysToday: birthdays
        .filter((b) => isBirthdayOn(b.month, b.day, today))
        .map((b) => ({ ...b, isMine: isMine(b.id) })),
      winners: winners.map(({ current_department, ...w }) => ({
        ...w,
        isMine: isMine(w.employee_id),
        canEdit: canAwardTo(req.user, { id: w.employee_id, department: current_department || w.department }),
      })),
    },
  });
});

exports.getBirthdays = handle(async (req, res) => {
  const year = Number(getPakistanDateString().slice(0, 4));
  const month = Number(req.query.month);
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    return fail(res, 400, "month must be between 1 and 12");
  }
  const data = (await activeBirthdays())
    .filter((b) => b.month === month)
    .map((b) => ({ ...b, day: celebratedDay(b.month, b.day, year) }));
  res.json({ success: true, data });
});

exports.listEmployees = handle(async (req, res) => {
  const [data] = await pool.query(
    `SELECT id, name, department, designation FROM employee_onboarding
      WHERE ${ACTIVE_EMPLOYEE} ORDER BY name`,
  );
  res.json({ success: true, data: data.filter((e) => canAwardTo(req.user, e)) });
});

// Create (no :id) or update one Employee of the Month.
exports.saveWinner = handle(async (req, res) => {
  const month = String(req.body.month || "");
  const message = String(req.body.message || "").trim();
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month > getPakistanDateString().slice(0, 7)) {
    return fail(res, 400, "Choose the current or a past month");
  }
  if (!message || message.length > 500) {
    return fail(res, 400, "Message is required (500 characters at most)");
  }

  const { id } = req.params;
  let existing;
  if (id) {
    existing = await findWinner(id);
    if (!existing) return fail(res, 404, "Announcement not found");
    if (!canAwardTo(req.user, existing)) return fail(res, 403, HR_DENIED);
  }

  const employeeId = Number(req.body.employee_id);
  const [[employee]] = await pool.query(
    `SELECT id, name, department, designation FROM employee_onboarding
      WHERE id = ? AND ${ACTIVE_EMPLOYEE}`,
    [employeeId],
  );
  // Editing the message of a past winner must still work after that person has left.
  if (!employee && existing?.employee_id !== employeeId) {
    return fail(res, 400, "Choose an active employee");
  }

  if (employee && !canAwardTo(req.user, employee)) return fail(res, 403, HR_DENIED);

  const fields = { month, message };
  if (employee) {
    Object.assign(fields, {
      employee_id: employee.id,
      employee_name: employee.name,
      department: employee.department,
      designation: employee.designation,
    });
  }

  if (id) {
    await pool.query("UPDATE employee_of_month SET ? WHERE id = ?", [fields, id]);
  } else {
    await pool.query("INSERT INTO employee_of_month SET ?", [
      { ...fields, created_by: req.user.email || null },
    ]);
  }
  res.status(id ? 200 : 201).json({ success: true });
});

exports.deleteWinner = handle(async (req, res) => {
  const existing = await findWinner(req.params.id);
  if (existing && !canAwardTo(req.user, existing)) return fail(res, 403, HR_DENIED);
  const [result] = await pool.query("DELETE FROM employee_of_month WHERE id = ?", [req.params.id]);
  if (!result.affectedRows) return fail(res, 404, "Announcement not found");
  res.json({ success: true });
});
