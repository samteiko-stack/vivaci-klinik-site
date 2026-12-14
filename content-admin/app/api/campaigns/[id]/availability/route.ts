import { hasAdminSession } from '@/lib/admin-auth';
import { readCampaign } from '@/lib/campaign-store';
import { getBookingServices, getBookingSlots } from '@/lib/bokadirekt';
export const dynamic = 'force-dynamic';
export async function GET(request: Request, context: { params: Promise<{id:string}> }) {
  // The account's booking-write connection must be verified before exposing this flow to customers.
  if (!await hasAdminSession()) return Response.json({ error: 'Unauthorized' }, { status: 401 });
  const campaign = await readCampaign((await context.params).id);
  if (!campaign?.data.bookingServiceId) return Response.json({ error: 'Välj en Bokadirekt-tjänst i kampanjens bokningsinställningar.' }, { status: 409 });
  const date = new URL(request.url).searchParams.get('date') ?? '';
  try {
    const service = (await getBookingServices()).find(item => item.id === campaign.data.bookingServiceId);
    if (!service) return Response.json({ error: 'Tjänsten är inte tillgänglig hos Bokadirekt. Välj en annan tjänst i admin.' }, { status: 409 });
    const slots = await getBookingSlots(service.id, date);
    return Response.json({ service, slots, canBook: false, connection: 'signin-required', timezone: 'Europe/Stockholm' }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (error) {
    const invalid = error instanceof Error && error.message.startsWith('Välj ett datum');
    return Response.json({ error: invalid ? error.message : 'Lediga tider kunde inte hämtas. Försök igen.' }, { status: invalid ? 400 : 502 });
  }
}
