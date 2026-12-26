const assert = require("assert");
const {
  computeCheckInStatus,
  rowToPolicy,
  DEFAULTS,
} = require("../utils/attendancePolicy");

const policy = rowToPolicy(DEFAULTS);

// On time night shift (21:00–21:15)
assert.strictEqual(computeCheckInStatus(21 * 60, policy).status, "Present");
assert.strictEqual(computeCheckInStatus(21 * 60 + 15, policy).status, "Present");

// Late after grace
const late = computeCheckInStatus(21 * 60 + 16, policy);
assert.strictEqual(late.status, "Late");
assert.strictEqual(late.lateByMinutes, 1);

// Half day morning window
assert.strictEqual(computeCheckInStatus(3 * 60, policy).status, "Half Day");

// Early/day window
assert.strictEqual(computeCheckInStatus(10 * 60, policy).status, "Present");

// Invalid gap 06:01–08:59
assert.strictEqual(computeCheckInStatus(7 * 60, policy).valid, false);

// Grace 30 → late starts at 21:30
const grace30 = rowToPolicy({ ...DEFAULTS, late_grace_minutes: 30 });
assert.strictEqual(computeCheckInStatus(21 * 60 + 20, grace30).status, "Present");
assert.strictEqual(computeCheckInStatus(21 * 60 + 31, grace30).status, "Late");

console.log("✅ attendance-policy.test.js passed");
