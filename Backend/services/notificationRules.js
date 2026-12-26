// Which successful API calls notify whom. One table, so controllers stay untouched.
const jwt = require("jsonwebtoken");
const schedule = require("node-schedule");
const pool = require("../config/database");
const { notify } = require("./notify");
const { resolveChatUserId, isAdminRole } = require("../utils/adminChatIdentity");
const { isBirthdayOn } = require("../utils/announcements");
const { getPakistanDateString } = require("../utils/timezone");

const HR = ["hr", "admins"];
const first = async (sql, params) => (await pool.query(sql, params))[0][0];
const day = (value) =>
  value instanceof Date ? value.toLocaleDateString("en-CA") : String(value || "").slice(0, 10);
const forDate = (value) => (value ? ` for ${day(value)}` : "");

// ── Applications ───────────────────────────────────────────
const application = (id) =>
  first(
    `SELECT a.*, o.name FROM applications a
       LEFT JOIN employee_onboarding o ON o.id = a.employee_id WHERE a.id = ?`,
    [id],
  );

const decided = (app, verdict) => ({
  to: app.employee_id,
  type: "application",
  title: `Application ${verdict}`,
  body: `Your ${app.application_type} application "${app.subject}" was ${verdict}.`,
});

const submitted = async (id) => {
  const app = await application(id);
  return {
    to: [...HR, app.assigned_to_employee_id],
    type: "application",
    title: "New application",
    body: `${app.name || "An employee"} submitted a ${app.application_type} application: ${app.subject}`,
  };
};

const approved = async ({ params, result }) => {
  const app = await application(params[0]);
  if (result.data?.status === "approved") return decided(app, "approved");
  const next = await first(
    "SELECT employee_id FROM application_assignees WHERE application_id = ? AND step_order = ?",
    [app.id, app.current_step],
  );
  return {
    to: result.data?.awaiting_hr || !next ? "hr" : next.employee_id,
    type: "application",
    title: "Application awaiting your approval",
    body: `${app.name || "An employee"}: ${app.subject}`,
  };
};

// ── Managed leave and attendance correction share one ticket flow ──
const TICKETS = {
  "managed-leaves": { table: "managed_leave_tickets", type: "leave", label: "Leave request", when: "start_date" },
  "attendance-corrections": {
    table: "attendance_corrections",
    type: "correction",
    label: "Attendance correction",
    when: "attendance_date",
  },
};

const ticketEvent = async (kind, id, stage) => {
  const { table, type, label, when } = TICKETS[kind];
  const t = await first(`SELECT * FROM ${table} WHERE id = ?`, [id]);
  const about = `${t.employee_name}${forDate(t[when])}`;
  if (stage === "created") {
    return { to: t.tagged_employee_id, type, title: `${label}: your review is needed`, body: about };
  }
  if (stage === "tagged" && t.tagged_status === "approved") {
    return { to: HR, type, title: `${label} awaiting HR`, body: about };
  }
  const verdict = (stage === "tagged" ? t.tagged_status : t.hr_status) === "approved" ? "approved" : "rejected";
  return { to: t.employee_id, type, title: `${label} ${verdict}`, body: `Your request${forDate(t[when])} was ${verdict}.` };
};

// ── Changes HR or Super Admin make to someone's records ────
const attendanceChanged = (employeeId, date) => ({
  to: employeeId,
  type: "attendance",
  title: "Attendance updated",
  body: `Your attendance record${forDate(date)} was updated.`,
});
const ofRecord = async (table, column, id) => {
  const row = await first(`SELECT employee_id, ${column} AS date FROM ${table} WHERE id = ?`, [id]);
  return row && attendanceChanged(row.employee_id, row.date);
};
const leaveChanged = (employeeId) => ({
  to: employeeId,
  type: "leave-record",
  title: "Leave balance updated",
  body: "Your leave record was updated.",
});

const payslips = async (where, params, title, verb) => {
  const [rows] = await pool.query(`SELECT employee_id, month, year FROM payroll_records WHERE ${where}`, params);
  return rows.map((r) => {
    const period = `${r.year}-${String(r.month).padStart(2, "0")}`;
    return {
      to: r.employee_id,
      type: "payroll",
      title,
      body: `Your payslip for ${period} ${verb}.`,
      dedupe: `payslip:${period}`,
      refresh: true,
    };
  });
};
const salaryStatus = (status, ids) =>
  status === "success" ? payslips("id IN (?)", [ids], "Salary paid", "is marked as paid") : null;

const winner = async (month) => {
  const w = await first("SELECT * FROM employee_of_month WHERE month = ?", [month]);
  if (!w) return null;
  const base = { type: "award", dedupe: `eom:${w.month}:${w.employee_id}` };
  return [
    {
      ...base,
      to: w.employee_id,
      title: "You are Employee of the Month!",
      body: `Congratulations! You were named Employee of the Month for ${w.month}.`,
    },
    // Same dedupe key, so the winner keeps the personal text above.
    { ...base, to: "all", title: "Employee of the Month", body: `${w.employee_name} is Employee of the Month for ${w.month}.` },
  ];
};

const companyWide = (type, title, body) => ({ to: "all", type, title, body });

// [method, path after /api/<version>, handler, optional lookup that must run before the change]
const RULES = [
  ["POST|PUT", /^\/announcements\/employee-of-month(?:\/\d+)?$/, ({ body }) => winner(body.month)],

  ["POST", /^\/applications$/, ({ result }) => submitted(result.data.id)],
  ["PATCH", /^\/applications\/(\d+)\/approve$/, approved],
  ["PATCH", /^\/applications\/(\d+)\/reject$/, async ({ params }) => decided(await application(params[0]), "rejected")],
  ["PUT", /^\/applications\/(\d+)\/status$/, async ({ params, body }) =>
    ["approved", "rejected"].includes(body.status) && decided(await application(params[0]), body.status)],
  ["PUT", /^\/adjustments\/close-ticket\/(\d+)$/, async ({ params }) => {
    const app = await application(params[0]);
    return { to: app.employee_id, type: "application", title: "Request resolved", body: `Your request "${app.subject}" was processed.` };
  }],

  ["POST", /^\/(managed-leaves|attendance-corrections)$/, ({ params, result }) =>
    ticketEvent(params[0], result.data.id, "created")],
  ["PUT", /^\/(managed-leaves|attendance-corrections)\/(tagged|hr)\/(\d+)$/, ({ params }) =>
    ticketEvent(params[0], params[2], params[1])],

  ["PUT", /^\/(?:adjustments\/)?attendance\/(\d+)$/, ({ params }) =>
    ofRecord("employee_attendance", "attendance_date", params[0])],
  ["POST", /^\/(?:adjustments\/attendance|attendance\/hr-create)$/, ({ body }) =>
    attendanceChanged(body.employee_id, body.attendance_date)],
  ["POST", /^\/adjustments\/absent$/, ({ body }) => attendanceChanged(body.employee_id, body.absent_date)],
  ["PUT", /^\/adjustments\/absent\/(\d+)(?:\/convert-to-paid-leave)?$/, ({ params }) =>
    ofRecord("employee_absent", "absent_date", params[0])],
  ["DELETE", /^\/adjustments\/absent\/(\d+)$/, ({ before }) => before,
    ({ params }) => ofRecord("employee_absent", "absent_date", params[0])],
  ["PUT", /^\/adjustments\/checkout-missing\/(\d+)$/, ({ params }) =>
    ofRecord("Employee_Checkout_Missing", "attendance_date", params[0])],
  ["POST", /^\/checkout-missing\/(\d+)\/resolve$/, ({ params }) =>
    ofRecord("Employee_Checkout_Missing", "attendance_date", params[0])],

  ["PUT", /^\/adjustments\/leaves\/(\d+)$/, ({ params }) => leaveChanged(params[0])],
  ["POST|PUT|DELETE", /^\/leaves\/employee\/(\d+)\/(?:markLeave|updateLeaveAllocation|removeLeaveRecord)$/,
    ({ params }) => leaveChanged(params[0])],

  ["POST", /^\/memos$/, async ({ result }) => {
    const memo = result.data;
    let to = "all";
    if (memo.target_type === "department") {
      const [rows] = await pool.query("SELECT id FROM employee_onboarding WHERE department = ? AND status = 'Active'", [
        memo.target_department,
      ]);
      to = rows.map((r) => r.id);
    }
    return { to, type: "memo", title: "New memo", body: memo.title };
  }],

  ["POST", /^\/payroll\/generate$/, ({ body }) =>
    payslips("month = ? AND year = ?", [body.month, body.year], "Payslip ready", "is ready")],
  ["PUT", /^\/payroll\/(\d+)\/edit$/, ({ params }) => payslips("id = ?", [params[0]], "Payslip updated", "was updated")],
  ["PUT", /^\/payroll\/(\d+)\/status$/, ({ params, body }) => salaryStatus(body.status, [params[0]])],
  ["PUT", /^\/payroll\/bulk-status$/, ({ body }) => salaryStatus(body.status, body.ids)],

  ["POST", /^\/advances$/, ({ body }) => ({
    to: body.employee_id,
    type: "advance",
    title: "Advance / loan recorded",
    body: "An advance or loan was added to your account.",
  })],
  ["PUT", /^\/advances\/(\d+)$/, async ({ params }) => {
    const row = await first("SELECT employee_id, status FROM employee_advances WHERE id = ?", [params[0]]);
    return { to: row.employee_id, type: "advance", title: "Advance / loan updated", body: `Status: ${row.status.replace(/_/g, " ")}.` };
  }],

  ["PUT", /^\/sales-targets\/(\d+)$/, ({ params }) => ({
    to: params[0],
    type: "target",
    title: "Sales target updated",
    body: "Your sales target was set or changed.",
  })],

  ["POST", /^\/employees$/, ({ result }) => ({
    to: HR,
    type: "onboarding",
    title: "New employee onboarded",
    body: `${result.data.name} joined ${result.data.department || "the company"}.`,
  })],

  ["POST", /^\/settings\/policies$/, ({ result }) => companyWide("policy", "New company policy", result.data.title)],
  ["PUT", /^\/company-calendar\/(\d{4}-\d{2}-\d{2})$/, ({ params, body }) => ({
    ...companyWide(
      "holiday",
      body.type === "working" ? "Working day announced" : "Holiday announced",
      `${params[0]}: ${body.title}`,
    ),
    dedupe: `calendar:${params[0]}`,
    refresh: true,
  })],
];

const matchRule = (method, path) => {
  for (const [methods, pattern, handler, before] of RULES) {
    const match = methods.split("|").includes(method) && pattern.exec(path);
    if (match) return { handler, before, params: match.slice(1) };
  }
  return null;
};

// Some of these routes have no auth middleware, so fall back to the token itself.
const actorId = async (req) => {
  let user = req.user;
  const token = req.headers.authorization?.split(" ")[1];
  if (!user && token) {
    try {
      user = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return null;
    }
  }
  if (!user) return null;
  return isAdminRole(user.role) ? resolveChatUserId(user) : Number(user.employeeId) || null;
};

const deliver = async (req, events) => {
  const actor = await actorId(req);
  for (const event of [].concat(events || []).filter(Boolean)) {
    await notify({ ...event, actorId: actor });
  }
};

/** Mount before the API routes. Never delays or fails the request it watches. */
const notificationMiddleware = (prefix) => async (req, res, next) => {
  const path = req.path.startsWith(prefix) ? req.path.slice(prefix.length).replace(/\/$/, "") : "";
  const rule = req.method !== "GET" && matchRule(req.method, path);
  if (!rule) return next();

  const warn = (error) => console.warn(`notification for ${req.method} ${path} failed:`, error.message);
  const context = { params: rule.params };
  if (rule.before) context.before = await rule.before(context).catch(warn);

  const json = res.json.bind(res);
  res.json = (result) => {
    if (res.statusCode < 300 && result?.success !== false) {
      Promise.resolve()
        .then(() => rule.handler({ ...context, body: req.body || {}, result }))
        .then((events) => deliver(req, events))
        .catch(warn);
    }
    return json(result);
  };
  next();
};

// ── Birthdays: month and day only, once per person per day ──
const notifyBirthdays = async (today = getPakistanDateString()) => {
  const [people] = await pool.query(
    `SELECT id, name, MONTH(dob) AS month, DAY(dob) AS day FROM employee_onboarding
      WHERE status = 'Active' AND COALESCE(designation, '') <> 'Super Admin' AND MONTH(dob) > 0`,
  );
  for (const p of people.filter((b) => isBirthdayOn(b.month, b.day, today))) {
    const base = { type: "birthday", dedupe: `birthday:${today}:${p.id}` };
    await notify({ ...base, to: p.id, title: `Happy Birthday, ${p.name}!`, body: "Wishing you a great day." });
    await notify({ ...base, to: "all", title: "Birthday today", body: `It is ${p.name}'s birthday today.` });
  }
};

// Hourly, so a server that was off at midnight or a corrected date of birth is still picked up.
const startBirthdayNotifications = () => {
  const run = () => notifyBirthdays().catch((error) => console.warn("birthday notifications:", error.message));
  run();
  schedule.scheduleJob("5 * * * *", run);
};

module.exports = { notificationMiddleware, matchRule, notifyBirthdays, startBirthdayNotifications };
