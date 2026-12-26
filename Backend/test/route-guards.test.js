// Mounts the real routers with stubbed controllers and database, so nothing is read or changed.
const express = require("express");
const http = require("http");
const jwt = require("jsonwebtoken");

jest.mock("../config/database", () => ({ query: jest.fn().mockResolvedValue([[]]) }));
jest.mock("../utils/adminChatIdentity", () => ({ isAdminRole: (r) => r === "admin" }));
const stub = () => new Proxy({}, { get: (t, k) => (t[k] ||= (req, res) => res.json({ reached: true })) });
jest.mock("../routes/controllers/employeeLeavesController", () => stub());
jest.mock("../routes/controllers/rolesController", () => stub());
jest.mock("../routes/controllers/onboardingController", () => stub());
jest.mock("../routes/controllers/cnicDocumentController", () => stub());
jest.mock("../routes/controllers/debugController", () => stub());
jest.mock("../routes/controllers/payrollController", () => stub());

process.env.JWT_SECRET = "test-secret";
let server;
beforeAll((done) => {
  const app = express();
  app.use(express.json());
  app.use("/leaves", require("../routes/leavesRoutes"));
  app.use("/roles", require("../routes/roleRoutes"));
  app.use("/payroll", require("../routes/payrollRoutes"));
  app.use("/", require("../routes/onboarding"));
  server = app.listen(0, () => done());
});
afterAll((done) => {
  server.close(done);
});

const status = (method, path, user, body) =>
  new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : "";
    const headers = { "content-type": "application/json", "content-length": Buffer.byteLength(data) };
    if (user) headers.authorization = `Bearer ${jwt.sign(user, "test-secret")}`;
    http.request({ port: server.address().port, method, path, headers }, (res) => {
      res.resume();
      resolve(res.statusCode);
    }).end(data);
  });

const writes = [
  ["PUT", "/leaves/resetYear"],
  ["POST", "/leaves/employee/1/markLeave"],
  ["POST", "/roles/users/1/roles"],
  ["POST", "/roles"],
  ["POST", "/payroll/generate"],
  ["PUT", "/payroll/bulk-status"],
  ["POST", "/employees"],
  ["PUT", "/employees/1"],
  ["DELETE", "/employees/1"],
];
const employee = { role: "Sales", userId: 9, employeeId: 7 };

test.each(writes)("%s %s needs a login and a permission", async (method, path) => {
  expect(await status(method, path)).toBe(401);
  expect(await status(method, path, employee, { salary: 1 })).toBe(403);
  expect(await status(method, path, { role: "admin" })).toBe(200);
});

test("employees may edit only their own contact details", async () => {
  expect(await status("PUT", "/employees/7", employee, { phone: "1" })).toBe(200);
  expect(await status("PUT", "/employees/7", employee, { salary: 1 })).toBe(403);
});

test("HR runs HR work but cannot assign roles", async () => {
  expect(await status("POST", "/leaves/employee/1/markLeave", { role: "HR" })).toBe(200);
  expect(await status("POST", "/roles/users/1/roles", { role: "HR" })).toBe(403);
});
