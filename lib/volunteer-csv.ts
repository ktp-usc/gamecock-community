import type { VolunteerRecord } from "@/lib/api/volunteers";
import { formatTotalHours } from "@/lib/time-entries";

// YYYY-MM-DD in local time, which sorts correctly in a spreadsheet
export function formatIsoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

// Quotes a CSV field; a leading = + - @ is prefixed so spreadsheets don't run it as a formula
export function toCsvField(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

// Full CSV text, starting with a BOM so Excel reads it as UTF-8.
// A null hours map means the time log didn't load, so the hours cells are left blank.
export function buildVolunteersCsv(
  volunteers: VolunteerRecord[],
  hoursByVolunteer: Map<string, number> | null,
) {
  const rows = [
    ["First Name", "Last Name", "Date Added", "Total Hours"],
    ...volunteers.map((volunteer) => [
      volunteer.firstName,
      volunteer.lastName,
      formatIsoDate(new Date(volunteer.createdAt)),
      hoursByVolunteer
        ? formatTotalHours(hoursByVolunteer.get(volunteer.id) ?? 0)
        : "",
    ]),
  ];
  return "\uFEFF" + rows.map((row) => row.map(toCsvField).join(",")).join("\r\n");
}
