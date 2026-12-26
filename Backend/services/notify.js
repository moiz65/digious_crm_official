// The one way to notify someone: store a row per recipient, then push it over the socket.
// shortcut: rows are never pruned; add a retention job when the table gets large.
const fs = require("fs");
const path = require("path");
const pool = require("../config/database");

let tableReady;
const ensureTable = () => {
  if (!tableReady) {
    const sql = fs.readFileSync(path.join(__dirname, "../migrations/create_notifications.sql"), "utf8");
    tableReady = pool.query(sql.replace(/^--.*$/gm, "")).catch((error) => {
      tableReady = undefined;
      throw error;
    });
  }
  return tableReady;
};

const room = (id) => `user:${id}`;

/**
 * `to` mixes employee_onboarding ids with the groups "all", "hr" and "admins".
 * `people` is [{ id, department, is_admin }] of active accounts. The actor is never notified.
 */
const resolveRecipients = (to, people, actorId) => {
  const ids = new Set();
  for (const target of [].concat(to)) {
    if (target === "all") people.forEach((p) => ids.add(Number(p.id)));
    else if (target === "admins") people.filter((p) => p.is_admin).forEach((p) => ids.add(Number(p.id)));
    else if (target === "hr") {
      people
        .filter((p) => String(p.department || "").trim().toLowerCase() === "hr")
        .forEach((p) => ids.add(Number(p.id)));
    } else if (Number(target) > 0) ids.add(Number(target));
  }
  ids.delete(Number(actorId));
  return [...ids];
};

// Emails are compared in JS because admin_users and employee_onboarding use different collations.
const activePeople = async () => {
  const [people] = await pool.query(
    "SELECT id, email, department FROM employee_onboarding WHERE status = 'Active'",
  );
  const [admins] = await pool.query("SELECT email FROM admin_users WHERE status = 'Active'");
  const adminEmails = new Set(admins.map((a) => String(a.email).toLowerCase()));
  return people.map((p) => ({ ...p, is_admin: adminEmails.has(String(p.email).toLowerCase()) }));
};

/**
 * @param {{to:any, type:string, title:string, body:string, actorId?:number, dedupe?:string, refresh?:boolean}} n
 * With `dedupe`, a repeat is ignored, or with `refresh` replaces the old row and becomes unread again.
 */
const notify = async ({ to, type, title, body, actorId = null, dedupe = null, refresh = false }) => {
  await ensureTable();
  const recipients = resolveRecipients(to, await activePeople(), actorId);
  const cut = (text, max) => String(text).slice(0, max);
  for (const recipientId of recipients) {
    const [result] = await pool.query(
      `INSERT INTO notifications (recipient_id, actor_id, type, title, body, dedupe_key)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE ${
         refresh
           ? "id = LAST_INSERT_ID(id), title = VALUES(title), body = VALUES(body), actor_id = VALUES(actor_id), is_read = 0, created_at = NOW()"
           : "id = id"
       }`,
      [recipientId, actorId, type, cut(title, 150), cut(body, 300), dedupe],
    );
    if (!result.affectedRows || !result.insertId) continue;
    global.io?.to(room(recipientId)).emit("notification", {
      id: result.insertId,
      type,
      title,
      body,
      actor_id: actorId,
      is_read: 0,
      created_at: new Date().toISOString(),
    });
  }
  return recipients;
};

module.exports = { notify, resolveRecipients, ensureTable, room };
