jest.mock("../config/database", () => ({ query: jest.fn() }));
jest.mock("../config/cloudinary", () => ({ uploader: { upload: jest.fn() } }));
const bcrypt = require("bcryptjs");
const pool = require("../config/database");
const me = require("../routes/controllers/meController");
const lock = require("../routes/controllers/passcodeLockController");

const staff = { role: "Sales", userId: 5, employeeId: 40 };
const admin = { role: "admin", userId: 2, employeeId: 40 };
const call = async (handler, user, body) => {
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  await handler({ user, body }, res);
  return { status: res.status.mock.calls[0]?.[0] || 200, body: res.json.mock.calls[0][0] };
};
const writes = () => pool.query.mock.calls.filter(([sql]) => /^(UPDATE|INSERT)/.test(sql));

// A passcode row (or none) for the lock, and an account password.
const db = async (row) => {
  const password = await bcrypt.hash("login-pass-1", 4);
  pool.query.mockImplementation(async (sql) => {
    if (sql.includes("information_schema")) return [[{ 1: 1 }]];
    if (sql.startsWith("SELECT password")) return [[{ password }]];
    if (sql.startsWith("SELECT id, passcode_hash")) return [row ? [row] : []];
    return [{ affectedRows: 1 }];
  });
};
beforeEach(() => pool.query.mockReset());

test("only own, whitelisted columns are written", async () => {
  await db();
  await call(me.updateMe, staff, { phone: "123", salary: 1, department: "HR", email: "x@y.z", name: "New", id: 99 });
  expect(writes()).toEqual([["UPDATE employee_onboarding SET phone = ? WHERE id = ?", ["123", 40]]]);
  pool.query.mockClear();
  expect((await call(me.updateMe, staff, { salary: 1 })).status).toBe(400);
  expect((await call(me.updateMe, admin, { role: "super_admin" })).status).toBe(400);
  expect(writes()).toEqual([]);
});

test("password change needs the current password and hits the right table", async () => {
  await db();
  expect((await call(me.changePassword, staff, { currentPassword: "nope", newPassword: "abcdefgh" })).status).toBe(401);
  expect((await call(me.changePassword, staff, { currentPassword: "login-pass-1", newPassword: "short" })).status).toBe(400);
  expect(writes()).toEqual([]);
  await call(me.changePassword, admin, { currentPassword: "login-pass-1", newPassword: "abcdefgh" });
  expect(writes()[0][0]).toContain("UPDATE admin_users");
});

test("lock is off without a passcode; turning it on creates one for this admin", async () => {
  await db();
  expect((await call(lock.getStatus, admin)).body.data).toEqual({ hasPasscode: false, enabled: false, isAdmin: true });
  expect((await call(lock.enable, admin, { passcode: "12" })).status).toBe(400);
  await call(lock.enable, admin, { passcode: "4821" });
  expect(writes()[0][0]).toContain("(admin_id,");
  expect(writes()[0][1][0]).toBe(2);
});

test("turning off or changing needs the passcode or login password", async () => {
  const row = { id: 9, passcode_hash: await bcrypt.hash("4821", 4), lock_enabled: 1, failed_attempts: 4, locked_until: null };
  await db(row);
  expect((await call(lock.disable, staff, {})).status).toBe(400);
  expect((await call(lock.disable, staff, { secret: "0000" })).status).toBe(401);
  expect(writes().some(([sql]) => sql.includes("lock_enabled"))).toBe(false);
  expect(writes()[0][1][1]).toBeInstanceOf(Date); // fifth wrong try locks
  for (const secret of ["4821", "login-pass-1"]) {
    expect((await call(lock.disable, staff, { secret })).status).toBe(200);
  }
  expect((await call(lock.change, staff, { secret: "bad", newPasscode: "9999" })).status).toBe(401);
  await db({ ...row, locked_until: new Date(Date.now() + 60000) });
  expect((await call(lock.disable, staff, { secret: "4821" })).status).toBe(423);
});
