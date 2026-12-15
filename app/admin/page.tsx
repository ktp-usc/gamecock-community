import AdminPageClient from "@/app/admin/admin-page-client";
import { isAdminSession } from "@/lib/auth/admin";

export default async function AdminPage() {
  const adminEmail = process.env.ADMIN_EMAIL ?? "";
  const initialAuthenticated = await isAdminSession();

  return (
    <AdminPageClient
      adminEmail={adminEmail}
      initialAuthenticated={initialAuthenticated}
    />
  );
}
