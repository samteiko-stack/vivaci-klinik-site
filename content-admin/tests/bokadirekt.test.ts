import assert from 'node:assert/strict';
import test from 'node:test';
import { parseBookingServices, parseBookingSlots, bookingDateTimestamp } from '../lib/bokadirekt.ts';
import { validateCampaign, prpCampaign } from '../lib/campaign.ts';
import { renderCampaign } from '../lib/campaign-html.ts';
const now = Date.parse('2026-03-20T12:00:00Z');

test('booking dates preserve Stockholm midnight across DST and reject invalid dates', () => {
  assert.equal(bookingDateTimestamp('2026-03-29', now), Date.parse('2026-03-28T23:00:00Z'));
  assert.equal(bookingDateTimestamp('2026-03-30', now), Date.parse('2026-03-29T22:00:00Z'));
  assert.throws(() => bookingDateTimestamp('2026-02-31', now));
  assert.throws(() => bookingDateTimestamp('2026-03-19', now));
  assert.throws(() => bookingDateTimestamp('2027-03-30', now));
  assert.throws(() => bookingDateTimestamp('../other', now));
});
test('service catalogue only includes active services from the Vivaci account', () => {
  const state = {ssrPlace:{id:51774,services:[{services:[
    {id:123,name:'Consultation',place:51774,duration:1800,price:0,about:{slug:'consultation'}},
    {id:124,name:'Inactive',place:51774,duration:1800,price:0,extra:{inactive:true}},
    {id:125,name:'Other clinic',place:999,duration:1800,price:0},
  ]}]}};
  const html = `<script>window.__PRELOADED_STATE__ = ${JSON.stringify(state)}\nwindow._INSTANCE_TYPE = "bokadirekt"</script>`;
  const services = parseBookingServices(html);
  assert.equal(services.length,1);
  assert.equal(services[0].duration,30);
  assert.ok(services[0].url.endsWith('consultation-123'));
  assert.throws(() => parseBookingServices('unavailable'));
  assert.throws(() => parseBookingServices(html.replace('51774','999')));
});
test('availability drops past and full appointments and keeps separate practitioners', () => {
  const slot = {start:'2026-03-21T12:00:00+01:00',duration:30,capacity:1,employeeId:10,serviceIds:[123],privateField:'excluded'};
  const slots = parseBookingSlots({availability:{fromErp:[slot,slot,{...slot,employeeId:11},{...slot,start:'2026-03-19T12:00:00+01:00'},{...slot,capacity:0}]}},123,now);
  assert.equal(slots.length,2);
  assert.deepEqual(Object.keys(slots[0]),['start','duration','employeeId']);
  assert.throws(() => parseBookingSlots({availability:{fromErp:[{...slot,start:'invalid'}]}},123,now));
  assert.throws(() => parseBookingSlots({availability:{fromErp:[{...slot,serviceIds:[999]}]}},123,now));
  assert.throws(() => parseBookingSlots({error:'provider error'},123,now));
});
test('booking calendar stays in authenticated previews until account integration is verified', () => {
  const campaign = {...prpCampaign,bookingServiceId:123};
  assert.doesNotThrow(() => validateCampaign(campaign));
  assert.throws(() => validateCampaign({...campaign,bookingServiceId:-1}));
  assert.throws(() => validateCampaign({...campaign,bookingServiceId:'123'}));
  assert.ok(!renderCampaign(campaign,{campaignId:'prp'}).includes('data-booking-calendar'));
  const preview = renderCampaign(campaign,{preview:true,campaignId:'prp'});
  assert.ok(preview.includes('data-booking-calendar="/api/campaigns/prp/availability"'));
  assert.ok(preview.includes('/js/vivaci-booking.js'));
  assert.ok(!renderCampaign(prpCampaign,{preview:true,campaignId:'prp'}).includes('/js/vivaci-booking.js'));
});
