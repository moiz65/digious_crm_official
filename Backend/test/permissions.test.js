jest.mock("../config/database", () => ({ query: jest.fn() }));
jest.mock("../utils/adminChatIdentity", () => ({ isAdminRole: (r) => r === "admin" }));
const pool = require("../config/database");
const { hasPermission, hasModule, requirePermission, ownEmployee } = require("../middleware/permissions");

test("admin and HR defaults; role management needs a grant", async () => {
  pool.query.mockResolvedValue([[]]);
  expect(await hasPermission({ role: "admin" }, "assign_roles")).toBe(true);
  expect(await hasPermission({ role: "HR" }, "manage_leaves")).toBe(true);
  expect(await hasPermission({ role: "HR" }, "assign_roles")).toBe(false);
  expect(await hasPermission({ role: "HR" }, "view_roles")).toBe(true);
  expect(await hasPermission({ role: "Sales" }, "manage_leaves")).toBe(false);
  pool.query.mockResolvedValue([[{ name: "manage_leaves", module: "leaves" }]]);
  expect(await hasPermission({ role: "Sales", userId: 5 }, "manage_leaves")).toBe(true);
});

test("own record passes, someone else's gets 403", async () => {
  pool.query.mockResolvedValue([[]]);
  const guard = requirePermission("view_leaves", { self: ownEmployee("id") });
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  const next = jest.fn();
  await guard({ user: { role: "Sales", employeeId: 7 }, params: { id: "7" } }, res, next);
  expect(next).toHaveBeenCalledTimes(1);
  await guard({ user: { role: "Sales", employeeId: 7 }, params: { id: "8" } }, res, next);
  expect(res.status).toHaveBeenCalledWith(403);
});

test("a module grant reads with any permission, writes only with the matching verb", async () => {
  const user = { role: "Development", userId: 9 };
  pool.query.mockResolvedValue([[{ name: "view_sales", module: "sales" }]]);
  expect(await hasModule(user, "sales", "GET")).toBe(true);
  expect(await hasModule(user, "sales", "DELETE")).toBe(false);
  expect(await hasModule(user, "payroll", "GET")).toBe(false);
  pool.query.mockResolvedValue([[{ name: "manage_sales", module: "sales" }]]);
  expect(await hasModule(user, "sales", "DELETE")).toBe(true);
});

test("manage_hr gives all HR work but never role management", async () => {
  pool.query.mockResolvedValue([[{ name: "manage_hr", module: "hr" }]]);
  const user = { role: "Development", userId: 9 };
  expect(await hasPermission(user, "manage_employees")).toBe(true);
  expect(await hasPermission(user, "assign_roles")).toBe(false);
});
