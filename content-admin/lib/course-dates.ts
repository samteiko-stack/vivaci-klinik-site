const months: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, maj: 5, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, dec: 12 };

/** Existing course content uses both Swedish and English display dates. */
export function courseDateIso(value: unknown): string {
  if (typeof value !== "string") return "";
  let iso = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const parts = iso.toLowerCase().replace(/[,\.]/g, "").split(/\s+/);
    if (parts.length !== 3) return "";
    const month = months[parts[0]] || months[parts[1]];
    const day = Number(months[parts[0]] ? parts[1] : parts[0]);
    const year = Number(parts[2]);
    if (!month || !day || !year) return "";
    iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  const date = new Date(`${iso}T12:00:00Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso ? "" : iso;
}

export function stockholmToday(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function courseDateLabel(value: string): string {
  const iso = courseDateIso(value);
  return iso ? new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)).replace(/\./g, "") : "";
}

/** Scheduling is shared across languages; translations must never supply availability. */
export function englishCourseDates(value: unknown): Record<string, unknown>[] {
  return (Array.isArray(value) ? value : []).filter((row): row is Record<string, unknown> => !!row && typeof row === "object" && !Array.isArray(row)).map(row => {
    const iso = courseDateIso(row.label);
    const label = iso ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)) : "";
    const status = String(row.seats ?? "");
    const count = status.match(/^(\d+)\s*platser?(?:\s*kvar)?$/i);
    const seats = /reserv|wait|full|slut|^0\s/i.test(status) ? "Waitlist" : count ? `${count[1]} places remaining` : /få platser/i.test(status) ? "Limited places remaining" : status ? "Contact us for availability" : "";
    return { ...row, label, seats };
  });
}
