const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

const mockConnection = { query: jest.fn(), release: jest.fn() };
jest.mock("../config/database", () => ({ getConnection: async () => mockConnection }));
jest.mock("../utils/adminChatIdentity", () => ({ ensureAdminChatEmployeeId: async () => 42 }));

const { login } = require("../routes/controllers/authController");

const run = async (rows) => {
  process.env.JWT_SECRET = "test-secret";
  mockConnection.query.mockReset().mockImplementation(async (sql) => [
    rows.find(([table]) => sql.includes(`FROM ${table}`))?.[1] || [],
  ]);
  const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
  await login({ body: { email: "a@b.c", password: "pw" }, headers: {}, ip: "::1" }, res);
  const { token } = res.json.mock.calls[0][0].data;
  const insert = mockConnection.query.mock.calls.find(([sql]) => sql.includes("INSERT INTO user_system_info"));
  return { token, insert, employeeId: jwt.decode(token).employeeId };
};

test.each([
  ["admin", [["admin_users", [{ id: 1, email: "a@b.c", password: bcrypt.hashSync("pw", 4), full_name: "A" }]]], 42],
  ["employee", [["user_as_employees", [{ id: 2, employee_id: 7, email: "a@b.c", password: bcrypt.hashSync("pw", 4), name: "E" }]]], 7],
])("%s login records a session for the issued token", async (_, rows, employeeId) => {
  const { token, insert, employeeId: inToken } = await run(rows);
  expect(inToken).toBe(employeeId);
  expect(insert[1][0]).toBe(employeeId);
  expect(insert[1][3]).toBe(token);
});
