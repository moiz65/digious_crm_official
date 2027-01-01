jest.mock("../config/database", () => ({ query: jest.fn(), getConnection: jest.fn() }));
jest.mock("../utils/timezone", () => ({ getPakistanDateString: () => "2027-01-01" }));
jest.mock("../middleware/auth", () => (req, res, next) => { req.user = JSON.parse(req.headers["x-user"]); next(); });
jest.mock("../utils/moduleAccess", () => ({ effectivePermissions: jest.fn() }));
const express = require("express");
const pool = require("../config/database");
const { effectivePermissions } = require("../utils/moduleAccess");
const { rolloverLeaveYear } = require("../utils/leaveYear");

const connection = {
  beginTransaction: jest.fn(), commit: jest.fn(), rollback: jest.fn(), release: jest.fn(),
  query: jest.fn(async () => [{ affectedRows: 1 }]),
};
let server;
beforeAll((done) => {
  const app = express().use(express.json()).use(require("../routes/leavesRoutes"));
  server = app.listen(0, () => done());
});
afterAll((done) => { server.close(() => done()); });
beforeEach(() => {
  jest.clearAllMocks();
  pool.query.mockResolvedValue([[]]);
  pool.getConnection.mockResolvedValue(connection);
  effectivePermissions.mockResolvedValue([]);
});

const reset = (user, body) => fetch(`http://localhost:${server.address().port}/resetYear`, {
  method: "PUT",
  headers: { "Content-Type": "application/json", "x-user": JSON.stringify(user) },
  body: JSON.stringify(body),
}).then((r) => r.status);

test("only Super Admin or a manage_leaves grant may reset; HR alone may not", async () => {
  expect(await reset({ role: "HR", userId: 1 }, { all: true })).toBe(403);
  expect(connection.query).not.toHaveBeenCalled();
  expect(await reset({ role: "admin" }, { all: true })).toBe(200);
  effectivePermissions.mockResolvedValue([{ name: "manage_leaves" }]);
  expect(await reset({ role: "HR", userId: 1 }, { employeeId: 5 })).toBe(200);
});

test("a missing or bad id never becomes a company-wide reset", async () => {
  for (const body of [{}, { employeeId: "5" }, { employeeId: 0, all: true }, { all: "yes" }]) {
    expect(await reset({ role: "admin" }, body)).toBe(400);
  }
  expect(connection.query).not.toHaveBeenCalled();
});

test("rollover logs the old counts first, then zeroes only earlier years", async () => {
  await rolloverLeaveYear();
  const [[log, logParams], [update, updateParams]] = connection.query.mock.calls;
  expect(log).toMatch(/INSERT INTO leave_resets/);
  expect(update).toMatch(/UPDATE employee_leaves/);
  expect(update).toMatch(/COALESCE\(leaves_year, YEAR\(created_at\)\) < \?/);
  expect(logParams).toEqual([2027, null, 2027]);
  expect(updateParams).toEqual([2027, 2027]);
});
