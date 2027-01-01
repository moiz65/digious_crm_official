// My Settings: people change their own details only. The id always comes from the token.
const bcrypt = require("bcryptjs");
const pool = require("../../config/database");
const cloudinary = require("../../config/cloudinary");
const { isAdminRole } = require("../../utils/adminChatIdentity");

// What each kind of account may change about itself: API field -> [column, max length, required]
const ADMIN_FIELDS = { name: ["full_name", 100, true], phone: ["phone", 20, false] };
const STAFF_FIELDS = {
  phone: ["phone", 20, true],
  address: ["address", 500, false],
  emergency_contact: ["emergency_contact", 255, false],
};

const fail = (res, status, message) => res.status(status).json({ success: false, message });

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res, isAdminRole(req.user.role));
  } catch (error) {
    console.error("my settings:", error);
    fail(res, 500, "Could not save your settings");
  }
};

exports.getMe = handle(async (req, res, admin) => {
  const [[row]] = await pool.query(
    admin
      ? "SELECT full_name AS name, email, phone FROM admin_users WHERE id = ?"
      : `SELECT name, email, phone, address, emergency_contact, profile_photo, department, designation, employee_id
           FROM employee_onboarding WHERE id = ?`,
    [admin ? req.user.userId : req.user.employeeId],
  );
  if (!row) return fail(res, 404, "Your account record was not found");
  return res.json({ success: true, data: { ...row, isAdmin: admin } });
});

exports.updateMe = handle(async (req, res, admin) => {
  const allowed = admin ? ADMIN_FIELDS : STAFF_FIELDS;
  const sets = [];
  const values = [];
  for (const [field, [column, max, required]] of Object.entries(allowed)) {
    if (req.body?.[field] === undefined) continue;
    const value = req.body[field];
    if (typeof value !== "string" || value.trim().length > max || (required && !value.trim())) {
      return fail(res, 400, `Check ${field.replace("_", " ")}: ${required ? "required, " : ""}${max} characters at most`);
    }
    sets.push(`${column} = ?`);
    values.push(value.trim());
  }
  if (!sets.length) return fail(res, 400, "Nothing to change");
  await pool.query(`UPDATE ${admin ? "admin_users" : "employee_onboarding"} SET ${sets.join(", ")} WHERE id = ?`, [
    ...values,
    admin ? req.user.userId : req.user.employeeId,
  ]);
  return res.json({ success: true, message: "Saved" });
});

exports.changePassword = handle(async (req, res, admin) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof newPassword !== "string" || newPassword.length < 8) {
    return fail(res, 400, "New password must be at least 8 characters");
  }
  const table = admin ? "admin_users" : "user_as_employees";
  const [[account]] = await pool.query(`SELECT password FROM ${table} WHERE id = ?`, [req.user.userId]);
  if (typeof currentPassword !== "string" || !account?.password || !(await bcrypt.compare(currentPassword, account.password))) {
    return fail(res, 401, "Current password is wrong");
  }
  await pool.query(
    `UPDATE ${table} SET password = ?${admin ? "" : ", request_password_change = 0"} WHERE id = ?`,
    [await bcrypt.hash(newPassword, 10), req.user.userId],
  );
  return res.json({ success: true, message: "Password changed" });
});

exports.uploadPhoto = handle(async (req, res, admin) => {
  if (admin) return fail(res, 400, "This account has no profile photo");
  // Only inline images: the upload service would also fetch a URL.
  if (!/^data:image\/(png|jpe?g|webp);base64,/.test(req.body?.image_base64 || "")) {
    return fail(res, 400, "Choose a PNG, JPG or WEBP image");
  }
  const { secure_url: url } = await cloudinary.uploader.upload(req.body.image_base64, {
    folder: `employee_profiles/${Number(req.user.employeeId)}/photos`,
    transformation: [{ width: 400, height: 400, crop: "fill", gravity: "face" }],
  });
  await pool.query("UPDATE employee_onboarding SET profile_photo = ? WHERE id = ?", [url, req.user.employeeId]);
  await pool
    .query("UPDATE employee_profiles SET profile_photo = ? WHERE employee_id = ?", [url, req.user.employeeId])
    .catch((error) => console.warn("employee_profiles photo:", error.message));
  return res.json({ success: true, data: { profile_photo: url } });
});
