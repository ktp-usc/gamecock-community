import { before, beforeEach, describe, mock, test } from "node:test";
import assert from "node:assert/strict";

type Row = { id: string; firstName: string; lastName: string };

// The volunteer an existing-name lookup finds, or null; each test sets it.
let existing: Row | null = null;

const findFirst = mock.fn<(args: unknown) => Promise<Row | null>>(async () => existing);
const create = mock.fn(async (args: { data: { firstName: string; lastName: string } }) => ({
  id: "new-id",
  ...args.data,
}));

// Fake database, so these tests need no Postgres.
mock.module("@/lib/prisma", {
  namedExports: { prisma: { volunteer: { findFirst, create } } },
});

let createVolunteer: typeof import("@/lib/server/volunteers").createVolunteer;
let POST: typeof import("@/app/api/volunteers/route").POST;

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/volunteers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

describe("createVolunteer same-name check", () => {
  before(async () => {
    ({ createVolunteer } = await import("@/lib/server/volunteers"));
    ({ POST } = await import("@/app/api/volunteers/route"));
  });

  beforeEach(() => {
    existing = null;
    findFirst.mock.resetCalls();
    create.mock.resetCalls();
  });

  test("a new name is created, trimmed, after a case-insensitive lookup", async () => {
    const volunteer = await createVolunteer({ firstName: "  Ann ", lastName: " Bell  " });

    assert.equal(volunteer.id, "new-id");
    assert.deepEqual(findFirst.mock.calls[0].arguments[0], {
      where: {
        firstName: { equals: "Ann", mode: "insensitive" },
        lastName: { equals: "Bell", mode: "insensitive" },
      },
    });
    assert.deepEqual(create.mock.calls[0].arguments[0], {
      data: { firstName: "Ann", lastName: "Bell" },
    });
  });

  test("an existing name is refused with 409 and nothing is created", async () => {
    existing = { id: "old-id", firstName: "Ann", lastName: "Bell" };

    await assert.rejects(createVolunteer({ firstName: "ann", lastName: "BELL" }), {
      name: "HttpError",
      status: 409,
      message: "A volunteer named Ann Bell already exists.",
    });
    assert.equal(create.mock.callCount(), 0);
  });

  test("allowDuplicate skips the check, and the flag is not saved", async () => {
    existing = { id: "old-id", firstName: "Ann", lastName: "Bell" };

    await createVolunteer({ firstName: "Ann", lastName: "Bell", allowDuplicate: true });

    assert.equal(findFirst.mock.callCount(), 0);
    assert.deepEqual(create.mock.calls[0].arguments[0], {
      data: { firstName: "Ann", lastName: "Bell" },
    });
  });

  test("allowDuplicate must be exactly true", async () => {
    existing = { id: "old-id", firstName: "Ann", lastName: "Bell" };

    await assert.rejects(
      createVolunteer({
        firstName: "Ann",
        lastName: "Bell",
        allowDuplicate: "yes" as unknown as boolean,
      }),
      { status: 409 },
    );
  });

  test("missing names still fail validation (400) before any lookup", async () => {
    await assert.rejects(createVolunteer({ firstName: "Ann", lastName: "  " }), {
      status: 400,
    });
    assert.equal(findFirst.mock.callCount(), 0);
  });

  test("POST /api/volunteers returns 409 JSON for an existing name", async () => {
    existing = { id: "old-id", firstName: "Ann", lastName: "Bell" };
    const response = await post({ firstName: "Ann", lastName: "Bell" });

    assert.equal(response.status, 409);
    assert.deepEqual(await response.json(), {
      error: "A volunteer named Ann Bell already exists.",
    });
  });

  test("POST /api/volunteers with allowDuplicate returns 201", async () => {
    existing = { id: "old-id", firstName: "Ann", lastName: "Bell" };
    const response = await post({ firstName: "Ann", lastName: "Bell", allowDuplicate: true });

    assert.equal(response.status, 201);
    assert.equal((await response.json()).volunteer.id, "new-id");
  });
});
