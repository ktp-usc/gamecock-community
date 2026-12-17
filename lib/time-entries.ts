
export type TimeEntryRecord = {
    id: string;
    volunteerId: string;
    clockIn: string;
    clockOut: string | null;
};


export type ClockInInput = {
    volunteerId: string;
};

export type ClockOutInput = {
    volunteerId: string;
};

export function isOpenTimeEntry(entry: TimeEntryRecord) {
    return entry.clockOut === null;
}

// displays the duration
export function getTimeEntryDurationHours(entry: TimeEntryRecord) {
    if (!entry.clockOut) return null;

    const start = new Date(entry.clockIn).getTime();
    const end = new Date(entry.clockOut).getTime();
    return Math.max(0, (end - start) / 3_600_000);
}
// Sums completed shifts per volunteer; open shifts (no clock-out yet) are left out
export function totalHoursByVolunteer(entries: TimeEntryRecord[]) {
    const totals = new Map<string, number>();

    for (const entry of entries) {
        const hours = getTimeEntryDurationHours(entry);

        if (hours !== null) {
            totals.set(entry.volunteerId, (totals.get(entry.volunteerId) ?? 0) + hours);
        }
    }

    return totals;
}

// Decimal hours rounded to 2 places, without trailing zeros (12.5, not 12.50)
export function formatTotalHours(hours: number) {
    return String(Math.round(hours * 100) / 100);
}
