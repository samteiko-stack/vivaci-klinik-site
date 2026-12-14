import { hasAdminSession } from '@/lib/admin-auth';
import { getBookingServices } from '@/lib/bokadirekt';
export const dynamic = 'force-dynamic';
export async function GET() {
  if (!await hasAdminSession()) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    return Response.json({ services: await getBookingServices(), connection: 'signin-required', loginUrl: 'https://konto.bokadirekt.se/login' }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    return Response.json({ error: 'Kunde inte hämta tjänster från Bokadirekt. Försök igen.' }, { status: 502 });
  }
}
