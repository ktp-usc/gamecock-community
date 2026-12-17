import { describe, test } from "node:test";
import assert from "node:assert/strict";

import type { VolunteerRecord } from "@/lib/api/volunteers";
import { buildVolunteersCsv, formatIsoDate, toCsvField } from "@/lib/volunteer-csv";

function volunteer(firstName: string, lastName: string, createdAt: Date): VolunteerRecord {
  return { id: `${firstName}-${lastName}`, firstName, lastName, createdAt: createdAt.toISOString() };
}

describe("buildVolunteersCsv", () => {
  test("starts with a BOM, has a header row and CRLF line endings", () => {
    const csv = buildVolunteersCsv(
      [
        volunteer("Ava", "Hayes", new Date(2026, 8, 1, 10)),
        volunteer("Ben", "James", new Date(2026, 9, 2, 10)),
      ],
      new Map([
        ["Ava-Hayes", 12.5],
        ["Ben-James", 4.25],
      ]),
    );

    assert.ok(csv.startsWith("\uFEFF"));
    assert.deepEqual(csv.slice(1).split("\r\n"), [
      '"First Name","Last Name","Date Added","Total Hours"',
      '"Ava","Hayes","2026-09-01","12.5"',
      '"Ben","James","2026-10-02","4.25"',
    ]);
  });

  test("an empty list gives only the header", () => {
    assert.equal(
      buildVolunteersCsv([], new Map()),
      '\uFEFF"First Name","Last Name","Date Added","Total Hours"',
    );
  });

  test("a volunteer with no completed shifts gets 0 hours", () => {
    const csv = buildVolunteersCsv([volunteer("Cy", "Reed", new Date(2026, 0, 1))], new Map());
    assert.equal(csv.split("\r\n")[1], '"Cy","Reed","2026-01-01","0"');
  });

  test("hours are left blank, not 0, when the time log didn't load", () => {
    const csv = buildVolunteersCsv([volunteer("Cy", "Reed", new Date(2026, 0, 1))], null);
    assert.equal(csv.split("\r\n")[1], '"Cy","Reed","2026-01-01",""');
  });

  test("keeps volunteers in the order given", () => {
    const csv = buildVolunteersCsv(
      [
        volunteer("Zoe", "Ward", new Date(2026, 0, 1)),
        volunteer("Ava", "Adams", new Date(2026, 0, 1)),
      ],
      new Map(),
    );

    const names = csv.split("\r\n").slice(1).map((row) => row.split(",")[0]);
    assert.deepEqual(names, ['"Zoe"', '"Ava"']);
  });
});

describe("toCsvField", () => {
  test("quotes plain values", () => {
    assert.equal(toCsvField("Ava"), '"Ava"');
  });

  test("doubles embedded quotes and keeps commas inside the field", () => {
    assert.equal(toCsvField('O"Brien, Jr.'), '"O""Brien, Jr."');
  });

  for (const prefix of ["=", "+", "-", "@", "\t", "\r"]) {
    test(`neutralizes a leading ${JSON.stringify(prefix)} so it is not run as a formula`, () => {
      assert.equal(toCsvField(`${prefix}SUM(A1)`), `"'${prefix}SUM(A1)"`);
    });
  }

  test("leaves those characters alone when they are not first", () => {
    assert.equal(toCsvField("Mary-Jane"), '"Mary-Jane"');
  });
});

describe("formatIsoDate", () => {
  test("uses the local calendar date, zero-padded", () => {
    assert.equal(formatIsoDate(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
    assert.equal(formatIsoDate(new Date(2026, 11, 31, 0, 0)), "2026-12-31");
  });
});
