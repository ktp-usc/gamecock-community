import { describe, test } from "node:test";
import assert from "node:assert/strict";

import {
  formatTotalHours,
  totalHoursByVolunteer,
  type TimeEntryRecord,
} from "@/lib/time-entries";

let nextId = 0;

// A shift starting at `start` lasting `minutes`; minutes = null means still clocked in
function shift(volunteerId: string, start: string, minutes: number | null): TimeEntryRecord {
  const clockIn = new Date(start);
  return {
    id: `e${nextId++}`,
    volunteerId,
    clockIn: clockIn.toISOString(),
    clockOut:
      minutes === null ? null : new Date(clockIn.getTime() + minutes * 60_000).toISOString(),
  };
}

describe("totalHoursByVolunteer", () => {
  test("adds up every completed shift for a volunteer", () => {
    const totals = totalHoursByVolunteer([
      shift("v1", "2026-12-01T14:00:00Z", 90),
      shift("v1", "2026-12-03T14:00:00Z", 120),
      shift("v1", "2026-12-05T14:00:00Z", 45),
    ]);

    assert.equal(totals.get("v1"), 4.25);
  });

  test("leaves out a shift that is still clocked in", () => {
    const totals = totalHoursByVolunteer([
      shift("v1", "2026-12-01T14:00:00Z", 60),
      shift("v1", "2026-12-15T14:00:00Z", null),
    ]);

    assert.equal(totals.get("v1"), 1);
  });

  test("keeps volunteers separate", () => {
    const totals = totalHoursByVolunteer([
      shift("v1", "2026-12-01T14:00:00Z", 60),
      shift("v2", "2026-12-01T14:00:00Z", 30),
      shift("v1", "2026-12-02T14:00:00Z", 30),
    ]);

    assert.deepEqual(Object.fromEntries(totals), { v1: 1.5, v2: 0.5 });
  });

  test("a volunteer with only an open shift has no total", () => {
    const totals = totalHoursByVolunteer([shift("v1", "2026-12-15T14:00:00Z", null)]);
    assert.equal(totals.has("v1"), false);
  });

  test("no shifts gives an empty map", () => {
    assert.equal(totalHoursByVolunteer([]).size, 0);
  });
});

describe("formatTotalHours", () => {
  test("rounds to 2 decimals without trailing zeros", () => {
    assert.equal(formatTotalHours(12.5), "12.5");
    assert.equal(formatTotalHours(4.25), "4.25");
    assert.equal(formatTotalHours(3), "3");
    assert.equal(formatTotalHours(0), "0");
    assert.equal(formatTotalHours(1 / 3), "0.33");
  });

  test("rounding happens once, after summing", () => {
    // Three 10-minute shifts: rounding each first would give 0.17 × 3 = 0.51
    const totals = totalHoursByVolunteer([
      shift("v1", "2026-12-01T14:00:00Z", 10),
      shift("v1", "2026-12-02T14:00:00Z", 10),
      shift("v1", "2026-12-03T14:00:00Z", 10),
    ]);

    assert.equal(formatTotalHours(totals.get("v1")!), "0.5");
  });
});
