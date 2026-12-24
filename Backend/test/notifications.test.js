jest.mock("../config/database", () => ({ query: jest.fn() }));
jest.mock("../middleware/auth", () => (req, res, next) => {
  req.user = { role: "Development", employeeId: 115, userId: 7 };
  next();
});

const express = require("express");
const pool = require("../config/database");
const { resolveRecipients } = require("../services/notify");
const { matchRule } = require("../services/notificationRules");

const people = [
  { id: 1, department: "HR", is_admin: false },
  { id: 2, department: "Development", is_admin: false },
  { id: 3, department: "Administration", is_admin: true },
];

test("groups and ids resolve once each, without the actor", () => {
  expect(resolveRecipients(["hr", "admins", 1, null], people)).toEqual([1, 3]);
  expect(resolveRecipients(["hr", "admins"], people, 1)).toEqual([3]);
  expect(resolveRecipients("all", people, 2)).toEqual([1, 3]);
  expect(resolveRecipients("2", people, 1)).toEqual([2]);
});

test("only the listed changes notify", () => {
  expect(matchRule("PATCH", "/applications/9/approve").params).toEqual(["9"]);
  expect(matchRule("PUT", "/managed-leaves/hr/4").params).toEqual(["managed-leaves", "hr", "4"]);
  expect(matchRule("GET", "/applications")).toBeNull();
  expect(matchRule("POST", "/expenses")).toBeNull();
});

test("a user can only mark their own notification as read", async () => {
  const app = express();
  app.use("/notifications", require("../routes/notificationRoutes"));
  const server = app.listen(0);
  pool.query.mockImplementation(async (sql, params) => {
    if (sql.includes("UPDATE")) return [{ affectedRows: params[1] === 115 && params[0] === "1" ? 1 : 0 }];
    return [[]];
  });
  const put = (id) => fetch(`http://127.0.0.1:${server.address().port}/notifications/${id}/read`, { method: "PUT" });
  expect((await put(1)).status).toBe(200);
  expect((await put(2)).status).toBe(404);
  expect(pool.query).toHaveBeenCalledWith(expect.stringContaining("recipient_id = ?"), ["2", 115]);
  server.close();
});

test("created_at leaves the server as epoch ms, so DB and app time zones can differ", async () => {
  const app = express();
  app.use("/notifications", require("../routes/notificationRoutes"));
  const server = app.listen(0);
  pool.query.mockReset();
  pool.query.mockImplementation(async (sql) => [sql.includes("COUNT") ? [{ unread: 0 }] : []]);
  await fetch(`http://127.0.0.1:${server.address().port}/notifications`);
  expect(pool.query).toHaveBeenCalledWith(expect.stringContaining("UNIX_TIMESTAMP(created_at) * 1000"), [115]);
  server.close();
});
