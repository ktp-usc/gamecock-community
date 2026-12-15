import { before, beforeEach, describe, mock, test } from "node:test";
import assert from "node:assert/strict";

const timeEntries = [
  { id: "e1", volunteerId: "v1", clockIn: "2026-12-14T15:00:00.000Z", clockOut: null },
];

let isAdmin = false;
let adminCheckError: Error | null = null;

const isAdminSession = mock.fn(async () => {
  if (adminCheckError) throw adminCheckError;
  return isAdmin;
});
const listTimeEntries = mock.fn<(volunteerId?: string) => Promise<typeof timeEntries>>(
  async () => timeEntries,
);

// Fakes for auth and the database, so these tests need neither.
mock.module("@/lib/auth/admin", { namedExports: { isAdminSession } });
mock.module("@/lib/server/time-entries", { namedExports: { listTimeEntries } });

let GET: typeof import("@/app/api/time-entries/route").GET;

function get(query = "") {
  return GET(new Request(`http://localhost/api/time-entries${query}`));
}

describe("GET /api/time-entries", () => {
  before(async () => {
    ({ GET } = await import("@/app/api/time-entries/route"));
  });

  beforeEach(() => {
    isAdmin = false;
    adminCheckError = null;
    isAdminSession.mock.resetCalls();
    listTimeEntries.mock.resetCalls();
  });

  test("full log without an admin session is 401 and lists nothing", async () => {
    const response = await get();

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "Admin sign-in required." });
    assert.equal(listTimeEntries.mock.callCount(), 0);
  });

  test("full log with an admin session returns every entry", async () => {
    isAdmin = true;
    const response = await get();

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { timeEntries });
    assert.deepEqual(listTimeEntries.mock.calls[0].arguments, [undefined]);
  });

  test("one volunteer's entries (the clock-in page) work without an admin session", async () => {
    const response = await get("?volunteerId=v1");

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { timeEntries });
    assert.deepEqual(listTimeEntries.mock.calls[0].arguments, ["v1"]);
    assert.equal(isAdminSession.mock.callCount(), 0);
  });

  test("a blank volunteerId counts as the full log and is 401", async () => {
    const response = await get("?volunteerId=%20%20");

    assert.equal(response.status, 401);
    assert.equal(listTimeEntries.mock.callCount(), 0);
  });

  test("if the session check fails, it is a 500 with no data", async () => {
    adminCheckError = new Error("auth server unreachable");
    const consoleError = mock.method(console, "error", () => {});

    try {
      const response = await get();

      assert.equal(response.status, 500);
      assert.deepEqual(await response.json(), { error: "Unexpected server error." });
      assert.equal(listTimeEntries.mock.callCount(), 0);
    } finally {
      consoleError.mock.restore();
    }
  });
});
