import type { VolunteerRecord } from "@/lib/api/volunteers";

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

// Full CSV text, starting with a BOM so Excel reads it as UTF-8
export function buildVolunteersCsv(volunteers: VolunteerRecord[]) {
  const rows = [
    ["First Name", "Last Name", "Date Added"],
    ...volunteers.map((volunteer) => [
      volunteer.firstName,
      volunteer.lastName,
      formatIsoDate(new Date(volunteer.createdAt)),
    ]),
  ];
  return "﻿" + rows.map((row) => row.map(toCsvField).join(",")).join("\r\n");
}
