import type { AreaEdit } from './serviceArea';
// "Look around as a mover": answers the mover screens' server calls on the phone,
// with sample customers. Nothing leaves the device.
import { upcomingDays } from './load';

export const DEMO_TOKEN = 'demo-mover';
export const DEMO_EMAIL = 'sample.mover@packrocket.co';

type Msg = { id: string; sender_type: 'customer' | 'mover'; body: string; created_at: string };
type Job = Record<string, any> & { id: string; status: string; messages: Msg[] };
const now = () => new Date().toISOString();
let n = 0; const id = () => `d${++n}`;

function fresh() {
  const d = upcomingDays(40), ago = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const jobs: Job[] = [
    { id: 'demo-1', status: 'sent', customer_name: 'Maya Lee', customer_phone: '(215) 555-0142', move_date: d[9], preferred_time: '8 to 10 AM', pickup_address: '412 Girard Ave, Philadelphia (Third floor, no elevator)', dropoff_address: '88 Bainbridge St, Philadelphia (Ground floor)', home_size: '1 bedroom', notes: 'The stairs turn halfway up. The couch came in through the window last time.', items: { sofa: 1, bed: 1, dresser: 1, tv: 1, lamp: 2, box: 18, plant: 2 }, messages: [] },
    { id: 'demo-2', status: 'sent', customer_name: 'Jordan Brooks', customer_phone: '(267) 555-0175', move_date: d[16], preferred_time: '1 to 3 PM', pickup_address: '1500 Spring Garden St, Philadelphia', dropoff_address: '22 Lancaster Ave, Ardmore', home_size: 'Studio', notes: '', items: { bed: 1, desk: 1, chair: 2, box: 10, bike: 1 }, messages: [] },
    { id: 'demo-3', status: 'offered', customer_name: 'Priya Shah', customer_phone: '(215) 555-0110', move_date: d[21], preferred_time: '10 to noon', pickup_address: '300 Arch St, Philadelphia', dropoff_address: '17 Elm Rd, Cherry Hill', home_size: '2 bedrooms', notes: 'Piano in the living room.', items: { sofa: 1, bed: 2, dresser: 2, piano: 1, box: 30 }, offer_pricing: 'fixed', offer_total: 1150, offer_window: '10 to noon', offer_message: 'Includes the piano with a dolly and boards.', messages: [] },
    { id: 'demo-4', status: 'booked', customer_name: 'Sam Ortiz', customer_phone: '(484) 555-0193', move_date: d[4], preferred_time: '8 to 10 AM', pickup_address: '901 Christian St, Philadelphia', dropoff_address: '45 Pine St, Philadelphia', home_size: '1 bedroom', notes: '', items: { sofa: 1, bed: 1, table: 1, chair: 4, box: 14 }, offer_pricing: 'hourly', offer_rate: 128, offer_hours: 3.5, offer_total: 448, offer_window: '8 to 10 AM', offer_message: 'Two of us, blankets and straps included.',
      messages: [{ id: id(), sender_type: 'customer', body: 'I booked you. See you then!', created_at: now() }, { id: id(), sender_type: 'mover', body: 'Thanks Sam. We will text when we leave the lot.', created_at: now() }, { id: id(), sender_type: 'customer', body: 'Park in the alley behind the building, the front is a bus stop.', created_at: now() }] },
    { id: 'demo-5', status: 'booked', customer_name: 'Ana Ruiz', customer_phone: '(215) 555-0188', move_date: ago, preferred_time: '10 to noon', pickup_address: '220 Tasker St, Philadelphia', dropoff_address: '9 Elm Ln, Collingswood', home_size: '1 bedroom', notes: '', items: { sofa: 1, bed: 1, dresser: 1, box: 16 }, offer_pricing: 'hourly', offer_rate: 128, offer_hours: 4, offer_total: 512, offer_window: '10 to noon', offer_message: '',
      review: { id: 'rv-1', rating: 5, comment: 'Dee and Nico wrapped everything twice and got the dresser up a tight stairwell without a scratch.', customerName: 'Ana R.', createdAt: ago, moveDate: ago, verified: true, moverReply: '' },
      messages: [{ id: id(), sender_type: 'customer', body: 'Thank you both, everything made it!', created_at: now() }] },
  ];
  return {
    jobs, photos: [] as string[], serviceIds: null as string[] | null, off: [] as string[], capacity: 1, prefs: null as any, archived: [] as string[], removed: [] as string[],
    area: { towns: [{ name: 'Philadelphia', state: 'PA', lat: 39.9526, lng: -75.1652 }, { name: 'Camden', state: 'NJ', lat: 39.9259, lng: -75.1196 }], moveTypes: { local: true, longDistance: false, interstate: true } } as AreaEdit,
    listing: { Name: 'Otter & Sons (sample)', City: 'Philadelphia', State: 'PA', 'Pricing Type': 'hourly', 'Hourly Rate': 128, 'Starting price': 0, 'Crew Size': 2, Insurance: 'insured', 'Truck Color': '#F2B632', Logo: [] as { url: string }[], 'Hero Photo': [] as { url: string }[], 'Truck Font': 'slab', 'Truck Line 1': 'Otter', 'Truck Line 2': '& Sons', Description: 'Two movers, one truck, and a lot of blankets.', Services: ['Apartments', 'Tight stairs', 'Packing'] } as Record<string, any>,
  };
}
let S = fresh();
export const resetDemoMover = () => { S = fresh(); };

const view = (j: Job) => {
  const { messages, ...rest } = j, last = messages[messages.length - 1];
  return { ...rest, created_at: now(), lastMessage: last ? { body: last.body, senderType: last.sender_type } : null, unreadCount: 0 };
};
const err = (message: string) => Object.assign(new Error(message), { status: 400 });
const photoUri = (form: any): string | null => {
  try { const p = form?._parts?.find((x: any[]) => x[0] === 'file')?.[1]; if (p?.uri) return p.uri; const f = form?.get?.('file'); return f?.uri ?? null; } catch { return null; }
};

export async function demoCall(path: string, opts: { body?: any; form?: any }): Promise<any> {
  await new Promise((r) => setTimeout(r, 250));
  const b = opts.body ?? {}, m = path.match(/^\/api\/leads\/([^/]+)\/(\w+)$/), job = m ? S.jobs.find((j) => j.id === m[1]) : undefined;
  const rv = path.match(/^\/api\/reviews\/([^/]+)\/reply$/);
  if (rv) { const j = S.jobs.find((x) => x.review?.id === rv[1]); if (!j) throw err('Review not found.'); j.review = { ...j.review, moverReply: String(b.reply ?? '') }; return { ok: true, review: j.review }; }
  if (path === '/api/messages') return { ok: true, messages: S.jobs.map(view) };
  if (path === '/api/movers/by-email') return { ok: true, record: { id: 'demo', fields: { ...S.listing, Photo: S.photos.map((url) => ({ url })) } } };
  if (path === '/api/update-listing') {
    if (b.truck_look) S.listing['Truck Look'] = b.truck_look;
    if (b.business_name) S.listing.Name = b.business_name;
    Object.assign(S.listing, { 'Pricing Type': b.pricing_type, 'Hourly Rate': Number(b.hourly_rate) || 0, 'Starting price': Number(b.starting_price) || 0, 'Crew Size': b.crew_size, Insurance: b.insurance_status ?? '', 'Truck Color': b.truck_color, 'Truck Font': b.truck_font, 'Truck Line 1': b.truck_line1, 'Truck Line 2': b.truck_line2, Description: b.description, Services: b.services });
    if (b.sample_cover !== undefined) S.listing['Hero Photo'] = b.sample_cover ? [{ url: b.sample_cover }] : [];
    if (b.sample_logo !== undefined) S.listing.Logo = b.sample_logo ? [{ url: b.sample_logo }] : [];
    if (Array.isArray(b.sample_photos)) S.photos = b.sample_photos;
    return { ok: true };
  }
  if (path === '/api/upload-gallery-photo') { const u = photoUri(opts.form); if (u && S.photos.length < 5) S.photos.push(u); return { ok: true, gallery: S.photos }; }
  if (path === '/api/upload-logo') { const u = photoUri(opts.form); if (u) S.listing.Logo = [{ url: u }]; return { ok: true, url: u }; }
  if (path === '/api/delete-gallery-photo') { S.photos = S.photos.filter((u) => u !== b.url); return { ok: true, gallery: S.photos }; }
  if (path === '/api/mover/services') {
    if (opts.body) { S.serviceIds = b.ids; return { ok: true, ids: b.ids }; }
    return { ok: true, ids: S.serviceIds, legacy: (S.listing.Services ?? []).join(', ') };
  }
  if (path === '/api/mover/service-areas') {
    if (opts.body) { S.area = { towns: b.towns, moveTypes: b.moveTypes }; return { ok: true, saved: b.towns.length, moverId: 'demo' }; }
    return { ok: true, ...S.area };
  }
  if (path === '/api/mover/delete-account') { resetDemoMover(); return { ok: true }; }
  // Sample mode answers these from the sample jobs above, so every screen can be tried.
  if (path === '/api/threads') return { ok: true, threads: S.jobs.filter((j) => j.status === 'booked' && !S.removed.includes(j.id)).map((j) => { const last = j.messages[j.messages.length - 1]; return { id: j.id, status: j.status, moveDate: j.move_date, closed: false, name: j.customer_name, listingId: null, truckColor: '', truckFont: '', truckLine1: '', truckLine2: '', moverLogo: '', lastMessage: last ? { body: last.body, senderType: last.sender_type, createdAt: last.created_at } : null, unreadCount: 0, archived: S.archived.includes(j.id) }; }) };
  const ts = path.match(/^\/api\/threads\/([^/]+)\/state$/);
  if (ts) { const a = b.action; S.archived = S.archived.filter((x) => x !== ts[1]); if (a === 'archive') S.archived.push(ts[1]); if (a === 'remove') S.removed.push(ts[1]); if (a === 'remove_history') S.jobs = S.jobs.filter((j) => j.id !== ts[1]); return { ok: true }; }
  if (path === '/api/prefs') {
    const kinds = ['messages', 'requests', 'offers', 'bookings', 'cancellations', 'reminders', 'approval', 'promos'], on = Object.fromEntries(kinds.map((k) => [k, k !== 'promos']));
    if (opts.body?.prefs) S.prefs = { ...opts.body.prefs, email: { ...opts.body.prefs.email, bookings: true, approval: true } };
    return { ok: true, prefs: S.prefs ?? { push: { ...on }, email: { ...on }, previews: true, readReceipts: true }, required: { email: ['bookings', 'approval'] } };
  }
  if (path === '/api/account/profile') return { ok: true, email: DEMO_EMAIL, name: 'Sample mover', phone: '', business: S.listing.Name, status: 'live', verified: false };
  if (path === '/api/mover/availability') { if (opts.body) { S.off = b.off ? [...new Set([...S.off, b.day])] : S.off.filter((d) => d !== b.day); return { ok: true }; } return { ok: true, capacity: S.capacity, unavailable: S.off, full: [] }; }
  if (path === '/api/mover/capacity') { S.capacity = Number(b.capacity) || 1; return { ok: true, capacity: S.capacity }; }
  if (path === '/api/mover/stats') {
    const today = new Date().toISOString().slice(0, 10), done = S.jobs.filter((j) => j.status === 'booked' && j.move_date < today), booked = S.jobs.filter((j) => j.status === 'booked');
    const months = [...Array(6)].map((_, i) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i); return d.toISOString().slice(0, 7); });
    return { ok: true, requests: S.jobs.length, booked: booked.length, upcoming: booked.length - done.length, completed: done.length, cancelled: S.jobs.filter((j) => j.status === 'cancelled').length, declined: S.jobs.filter((j) => j.status === 'declined').length, open: S.jobs.filter((j) => j.status === 'sent' || j.status === 'offered').length, conversion: booked.length / S.jobs.length, responseMinutes: 42, rating: 5, reviews: 1, agreedValue: done.reduce((a, j) => a + (Number(j.offer_total) || 0), 0), monthly: months.map((m) => ({ month: m, completed: done.filter((j) => j.move_date.slice(0, 7) === m).length })) };
  }
  if (!job) throw err('That request is gone.');
  if (m![2] === 'messages') {
    if (opts.body) { job.messages.push({ id: id(), sender_type: 'mover', body: String(b.body), created_at: now() }); return { ok: true }; }
    return { ok: true, messages: job.messages, lead: { moverName: S.listing.Name, customerName: job.customer_name, customerPhone: job.customer_phone, moveDate: job.move_date } };
  }
  if (m![2] === 'offer') {
    if (!['sent', 'offered'].includes(job.status)) throw err('This request is closed.');
    const total = b.pricing === 'hourly' ? Math.round(b.rate * b.hours) : Number(b.total);
    Object.assign(job, { status: 'offered', offer_pricing: b.pricing, offer_rate: b.rate ?? null, offer_hours: b.hours ?? null, offer_total: total, offer_window: b.window, offer_message: b.message });
    // In the sample, the customer says yes a few seconds later, so you can see a booking land.
    setTimeout(() => { if (job.status !== 'offered') return; job.status = 'booked'; job.messages.push({ id: id(), sender_type: 'customer', body: `I booked you for ${job.preferred_time ?? 'that morning'}. Thanks!`, created_at: now() }); }, 8000);
    return { ok: true };
  }
  if (m![2] === 'decline') { job.status = 'declined'; return { ok: true }; }
  throw err('Not available in the sample.');
}
