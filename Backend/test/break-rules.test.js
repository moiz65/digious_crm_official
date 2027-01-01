jest.mock("../config/database", () => ({ query: jest.fn() }));
const pool = require("../config/database");
const rules = require("../utils/breakRules");

beforeEach(() => rules.invalidateBreakRulesCache());

test("only active rules can be started; a deleted built-in is refused", async () => {
  pool.query.mockResolvedValue([[{ id: 1, break_type: "Tea Break", break_duration_minutes: 7 }]]);
  expect(await rules.isAllowedBreakType("Tea")).toBe(true);
  expect(await rules.isAllowedBreakType("Smoke")).toBe(false);
  expect((await rules.getBreakConfig("Tea")).allowedMinutes).toBe(7);
});

test("no rules means no breaks, an unreadable table falls back", async () => {
  pool.query.mockResolvedValue([[]]);
  expect(await rules.isAllowedBreakType("Smoke")).toBe(false);
  rules.invalidateBreakRulesCache();
  pool.query.mockRejectedValue(new Error("down"));
  expect(await rules.isAllowedBreakType("Smoke")).toBe(true);
});

test("daily limits", () => {
  const dinner = { allowedMinutes: 30 };
  expect(rules.breakLimitMessage("Dinner", dinner, { dinner_break_duration_minutes: 30 })).toMatch(/30 min/);
  expect(rules.breakLimitMessage("Dinner", dinner, { dinner_break_duration_minutes: 29 })).toBeNull();
  expect(rules.breakLimitMessage("Smoke", { maxPerDay: 9 }, { smoke_break_count: 9 })).toMatch(/limit/);
  expect(rules.breakLimitMessage("Tea", {}, {})).toBeNull();
});
