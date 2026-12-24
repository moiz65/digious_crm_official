jest.mock("../config/database", () => ({ query: jest.fn() }));
jest.mock("../utils/adminChatIdentity", () => ({ isAdminRole: (r) => r === "admin" }));
const pool = require("../config/database");
const { hasPermission, requirePermission, ownEmployee } = require("../middleware/permissions");

test("admin and HR defaults; role management needs a grant", async () => {
  pool.query.mockResolvedValue([[]]);
  expect(await hasPermission({ role: "admin" }, "assign_roles")).toBe(true);
  expect(await hasPermission({ role: "HR" }, "manage_leaves")).toBe(true);
  expect(await hasPermission({ role: "HR" }, "assign_roles")).toBe(false);
  expect(await hasPermission({ role: "HR" }, "view_roles")).toBe(true);
  expect(await hasPermission({ role: "Sales" }, "manage_leaves")).toBe(false);
  pool.query.mockResolvedValue([[{ 1: 1 }]]);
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
