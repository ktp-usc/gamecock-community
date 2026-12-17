import { afterEach, before, beforeEach, describe, mock, test } from "node:test";
import assert from "node:assert/strict";

// Session returned by the fake auth server; each test sets it.
let session: { user?: { email?: string } } | null = null;
const getSession = mock.fn(async () => ({ data: session }));

mock.module("@/lib/auth/server", {
  namedExports: { authServer: { getSession } },
});

let isAdminSession: typeof import("@/lib/auth/admin").isAdminSession;

describe("isAdminSession", () => {
  before(async () => {
    ({ isAdminSession } = await import("@/lib/auth/admin"));
  });

  const originalAdminEmail = process.env.ADMIN_EMAIL;

  beforeEach(() => {
    session = null;
    getSession.mock.resetCalls();
    process.env.ADMIN_EMAIL = "admin@example.com";
  });

  afterEach(() => {
    if (originalAdminEmail === undefined) {
      delete process.env.ADMIN_EMAIL;
    } else {
      process.env.ADMIN_EMAIL = originalAdminEmail;
    }
  });

  test("is false without ADMIN_EMAIL, and never asks the auth server", async () => {
    delete process.env.ADMIN_EMAIL;
    session = { user: { email: "admin@example.com" } };

    assert.equal(await isAdminSession(), false);
    assert.equal(getSession.mock.callCount(), 0);
  });

  test("is true for the admin email, ignoring case", async () => {
    session = { user: { email: "Admin@Example.COM" } };
    assert.equal(await isAdminSession(), true);
  });

  test("is false for a different signed-in user", async () => {
    session = { user: { email: "someone@example.com" } };
    assert.equal(await isAdminSession(), false);
  });

  test("is false with no session", async () => {
    session = null;
    assert.equal(await isAdminSession(), false);
  });

  test("is false when the session has no email", async () => {
    session = { user: {} };
    assert.equal(await isAdminSession(), false);
  });
});
