export const VIVACI_BOKADIREKT_PLACE = 51774;
export type BookingService = { id: number; name: string; duration: number; price: number; url: string };
export type BookingSlot = { start: string; duration: number; employeeId: number };

export class BookingProviderError extends Error {}

export function parseBookingServices(html: string): BookingService[] {
  const match = html.match(/window\.__PRELOADED_STATE__\s*=\s*(\{[\s\S]*?\})\s*(?:;?\s*window\.|;?\s*<\/script>)/);
  if (!match) throw new BookingProviderError('Bokadirekts tjänster kunde inte hämtas.');
  const place = JSON.parse(match[1]).ssrPlace;
  if (place?.id !== VIVACI_BOKADIREKT_PLACE || !Array.isArray(place.services)) {
    throw new BookingProviderError('Bokadirekts tjänster kunde inte hämtas.');
  }
  return place.services.filter((group: { active?: boolean }) => group.active !== false).flatMap((group: { services?: unknown[] }) => group.services ?? [])
    .filter((service: Record<string, unknown>) => service.place === VIVACI_BOKADIREKT_PLACE && Number.isSafeInteger(service.id) && Number(service.id) > 0)
    .filter((service: { extra?: { inactive?: boolean }; about?: { settings?: { isAddOn?: boolean } } }) => !service.extra?.inactive && !service.about?.settings?.isAddOn)
    .map((service: { id: number; name: string; duration: number; price: number; about?: { slug?: string } }) => {
      if (typeof service.name !== 'string' || !Number.isFinite(service.duration) || !Number.isFinite(service.price)) {
        throw new BookingProviderError('Bokadirekts tjänster kunde inte läsas.');
      }
      return {
        id: service.id, name: service.name, duration: service.duration / 60, price: service.price,
        url: `https://www.bokadirekt.se/boka-tjanst/vivaci-klinik-51774/${encodeURIComponent(service.about?.slug || 'behandling')}-${service.id}`,
      };
    });
}

export async function getBookingServices(): Promise<BookingService[]> {
  const response = await fetch('https://www.bokadirekt.se/places/vivaci-klinik-51774', {
    cache: 'force-cache', next: { revalidate: 300 }, signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new BookingProviderError('Bokadirekt svarar inte just nu. Försök igen.');
  return parseBookingServices(await response.text());
}

export function stockholmDate(timestamp = Date.now()): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm' }).format(timestamp);
}

export function bookingDateTimestamp(date: string, now = Date.now()): number {
  const utc = Date.parse(date + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(utc) || new Date(utc).toISOString().slice(0,10) !== date || date < stockholmDate(now) || utc > now + 90 * 86400000) {
    throw new Error('Välj ett datum inom de kommande 90 dagarna.');
  }
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Stockholm', hour: '2-digit', hourCycle: 'h23' }).format(utc));
  return utc - hour * 3600000;
}

export function parseBookingSlots(body: unknown, serviceId: number, now = Date.now()): BookingSlot[] {
  const raw = (body as { availability?: { fromErp?: unknown } })?.availability?.fromErp;
  if (!Array.isArray(raw)) throw new BookingProviderError('Lediga tider kunde inte läsas. Försök igen.');
  const slots = new Map<string, BookingSlot>();
  for (const slot of raw) {
    if (!slot || typeof slot.start !== 'string' || !Number.isFinite(Date.parse(slot.start)) || !Array.isArray(slot.serviceIds) || !slot.serviceIds.includes(serviceId) || !Number.isSafeInteger(slot.employeeId) || !Number.isFinite(slot.duration) || slot.duration <= 0 || !Number.isFinite(slot.capacity)) {
      throw new BookingProviderError('Lediga tider kunde inte läsas. Försök igen.');
    }
    if (Date.parse(slot.start) <= now || slot.capacity < 1) continue;
    slots.set(`${slot.start}:${slot.employeeId}`, { start: slot.start, duration: slot.duration, employeeId: slot.employeeId });
  }
  return [...slots.values()].sort((a,b) => Date.parse(a.start) - Date.parse(b.start) || a.employeeId - b.employeeId);
}

export async function getBookingSlots(serviceId: number, date: string): Promise<BookingSlot[]> {
  if (!Number.isSafeInteger(serviceId) || serviceId <= 0) throw new Error('Välj en tjänst.');
  const timestamp = bookingDateTimestamp(date);
  const response = await fetch(`https://www.bokadirekt.se/api/book/${serviceId}/${VIVACI_BOKADIREKT_PLACE}/${timestamp}/0?reborn=true`, {
    headers: { Accept: 'application/json' }, cache: 'force-cache', next: { revalidate: 20 }, signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new BookingProviderError('Bokadirekt svarar inte just nu. Försök igen.');
  return parseBookingSlots(await response.json(), serviceId);
}
