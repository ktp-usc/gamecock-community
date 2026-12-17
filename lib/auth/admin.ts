// True when the current request carries the admin's Neon Auth session
export async function isAdminSession() {
  const adminEmail = process.env.ADMIN_EMAIL ?? "";

  if (!adminEmail) {
    return false;
  }

  // Loaded lazily so routes that only sometimes check (e.g. time entries for
  // the clock-in page) don't depend on the auth config being present.
  const { authServer } = await import("@/lib/auth/server");
  const { data: session } = await authServer.getSession();
  return session?.user?.email?.toLowerCase() === adminEmail.toLowerCase();
}
