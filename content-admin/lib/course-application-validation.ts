import { courseDateIso, stockholmToday } from "./course-dates.ts";

export type CourseApplication = {
  id: string; createdAt: string; courseSlug: string; courseTitle: string;
  date: string; time: string; waitlist: boolean;
  consent: true; name: string; email: string; phone: string; organisation: string; role: string; message: string;
};

export class ApplicationError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

export function validateCourseApplication(raw: unknown, course: Record<string, unknown>, now = new Date()): CourseApplication {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new ApplicationError("Invalid application");
  const input = raw as Record<string, unknown>;
  function field(key: string, max: number, required = true): string {
    const value = input[key];
    if (typeof value !== "string" || value.length > max || (required && !value.trim())) throw new ApplicationError(`Invalid ${key}`);
    return value.trim();
  }
  const id = field("id", 36);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) throw new ApplicationError("Invalid request ID");
  const courseSlug = field("courseSlug", 100);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(courseSlug) || course.slug !== courseSlug) throw new ApplicationError("Invalid course");
  const email = field("email", 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApplicationError("Invalid email");
  const phone = field("phone", 40);
  if (!/^[+\d\s().-]{6,40}$/.test(phone) || phone.replace(/\D/g, "").length < 6) throw new ApplicationError("Invalid phone");
  const role = field("role", 80);
  if (!["doctor", "dentist", "nurse", "therapist", "manager", "other"].includes(role)) throw new ApplicationError("Invalid role");
  if (input.consent !== true) throw new ApplicationError("Consent is required");
  const requested = field("date", 10, false);
  const date = courseDateIso(requested);
  const today = stockholmToday(now);
  if (requested && (!date || date < today || date > `${Number(today.slice(0,4))+5}${today.slice(4)}`)) throw new ApplicationError("Invalid date");
  const upcoming = (Array.isArray(course.dates) ? course.dates : []).filter((row): row is Record<string, unknown> => !!row && typeof row === "object" && !Array.isArray(row)).filter(row => courseDateIso(row.label) >= today);
  const session = upcoming.find(row => courseDateIso(row.label) === date && String(row.time ?? "") === String(input.time ?? ""));
  if (upcoming.length && !session) throw new ApplicationError("The course date has changed. Please select an available session.", 409);
  return {
    id, createdAt: now.toISOString(), courseSlug, courseTitle: String(course.title || courseSlug),
    date, time: session ? String(session.time ?? "") : "", waitlist: !!session && /reserv|wait|full|slut|^0\s/i.test(String(session.seats ?? "")),
    consent: true, name: field("name", 120), email, phone, organisation: field("organisation", 160), role, message: field("message", 2000, false),
  };
}
