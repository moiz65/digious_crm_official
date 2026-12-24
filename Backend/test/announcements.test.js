const { isBirthdayOn, celebratedDay, canManageAnnouncements, canAwardTo } = require("../utils/announcements");

jest.mock("../config/database", () => ({}));

test("birthday matches month and day only", () => {
  expect(isBirthdayOn(12, 24, "2026-12-24")).toBe(true);
  expect(isBirthdayOn(12, 24, "2026-12-25")).toBe(false);
  expect(isBirthdayOn(11, 24, "2026-12-24")).toBe(false);
});

test("29 Feb is celebrated on 28 Feb in non-leap years", () => {
  expect(isBirthdayOn(2, 29, "2027-02-28")).toBe(true);
  expect(isBirthdayOn(2, 29, "2028-02-28")).toBe(false);
  expect(isBirthdayOn(2, 29, "2028-02-29")).toBe(true);
  expect(isBirthdayOn(2, 29, "2027-03-01")).toBe(false);
  expect(celebratedDay(2, 29, 2100)).toBe(28);
});

test("only HR and Super Admin can manage", () => {
  for (const role of ["HR", "hr", "admin", "super_admin", "Super Admin"]) {
    expect(canManageAnnouncements({ role })).toBe(true);
  }
  for (const role of ["Sales", "Development", "Administration", "employee", "", undefined]) {
    expect(canManageAnnouncements({ role })).toBe(false);
  }
});

test("HR cannot award HR or themselves; Super Admin can", () => {
  const hr = { role: "HR", employeeId: 5 };
  expect(canAwardTo(hr, { id: 9, department: "Sales" })).toBe(true);
  expect(canAwardTo(hr, { id: 9, department: "HR" })).toBe(false);
  expect(canAwardTo(hr, { id: 5, department: "Sales" })).toBe(false);
  expect(canAwardTo({ role: "admin" }, { id: 9, department: "HR" })).toBe(true);
  expect(canAwardTo({ role: "Sales" }, { id: 9, department: "Sales" })).toBe(false);
});
