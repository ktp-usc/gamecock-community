import { isAdminSession } from "@/lib/auth/admin";
import { jsonError, jsonErrorFromUnknown, optionalString } from "@/lib/route-helpers";
import { listTimeEntries } from "@/lib/server/time-entries";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const volunteerId = optionalString(searchParams.get("volunteerId"));

        // The full log is admin-only; the clock-in page only asks for one volunteer.
        if (!volunteerId && !(await isAdminSession())) {
            return jsonError("Admin sign-in required.", 401);
        }

        const timeEntries = await listTimeEntries(volunteerId ?? undefined);

        return Response.json({ timeEntries });
    } catch (error) {
        return jsonErrorFromUnknown(error);
    }
}
