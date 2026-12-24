// Every query is scoped to the caller's own recipient id.
const express = require("express");
const pool = require("../config/database");
const authMiddleware = require("../middleware/auth");
const { ensureTable } = require("../services/notify");
const { resolveChatUserId, isAdminRole } = require("../utils/adminChatIdentity");

const router = express.Router();
router.use(authMiddleware);

// No userId fallback for staff: user_as_employees.id is someone else's employee_onboarding.id.
const recipientOf = async (user) =>
  isAdminRole(user.role) ? resolveChatUserId(user) : Number(user.employeeId) || null;

const handle = (fn) => async (req, res) => {
  try {
    await ensureTable();
    const me = await recipientOf(req.user);
    if (!me) return res.status(403).json({ success: false, message: "No employee identity" });
    return await fn(req, res, me);
  } catch (error) {
    console.error("notifications:", error);
    return res.status(500).json({ success: false, message: "Could not process notifications" });
  }
};

router.get("/", handle(async (req, res, me) => {
  const [items] = await pool.query(
    // Epoch ms: a bare DATETIME is misread when the DB and app time zones differ.
    `SELECT id, type, title, body, actor_id, is_read, UNIX_TIMESTAMP(created_at) * 1000 AS created_at
       FROM notifications WHERE recipient_id = ? ORDER BY created_at DESC, id DESC LIMIT 30`,
    [me],
  );
  const [[{ unread }]] = await pool.query(
    "SELECT COUNT(*) AS unread FROM notifications WHERE recipient_id = ? AND is_read = 0",
    [me],
  );
  res.json({ success: true, data: { items, unread } });
}));

router.put("/read-all", handle(async (req, res, me) => {
  await pool.query("UPDATE notifications SET is_read = 1 WHERE recipient_id = ?", [me]);
  res.json({ success: true });
}));

router.put("/:id/read", handle(async (req, res, me) => {
  const [result] = await pool.query("UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_id = ?", [
    req.params.id,
    me,
  ]);
  if (!result.affectedRows) return res.status(404).json({ success: false, message: "Notification not found" });
  res.json({ success: true });
}));

module.exports = router;
