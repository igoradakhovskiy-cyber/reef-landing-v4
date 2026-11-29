// POST /api/lead: the enquiry form posts here (same origin), and this Pages Function passes the enquiry on to
// the Apps Script of the Google Sheet «The Reef · Заявки с лендинга», which saves it and sends it to Telegram.
// Only Cloudflare sees the visitor's real IP, so it is added here. The request to the script is signed with the
// APPS_SECRET secret (Cloudflare → reef-residence → Settings → Variables and secrets); the script refuses
// anything unsigned, so nobody can post enquiries around the site or around an IP block.
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxl3h4nm9hB8_vaYz-DWH2JznKNvJ5HOxbrDtpi2dyqqh3F_4-j4dIsbf_35EMG5X_SrQ/exec';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
});
const hostOf = value => { try { return new URL(value).host; } catch (e) { return ''; } };

export async function onRequestPost({ request, env }) {
  // Only the site itself may post: a browser always sends Origin (or at least Referer) for this request.
  const host = new URL(request.url).host;
  const from = hostOf(request.headers.get('Origin')) || hostOf(request.headers.get('Referer'));
  if (from !== host) return json({ ok: false, error: 'origin' }, 403);
  if (!env.APPS_SECRET) return json({ ok: false, error: 'not configured' }, 503);

  let data;
  try { data = await request.json(); } catch (e) { return json({ ok: false, error: 'bad request' }, 400); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ ok: false, error: 'bad request' }, 400);

  const cf = request.cf || {};
  const body = Object.assign({}, data, {
    action: 'lead',
    secret: env.APPS_SECRET,
    ip: request.headers.get('CF-Connecting-IP') || '',
    ip_country: cf.country || '',
    ip_city: cf.city || '',
    ua: (request.headers.get('User-Agent') || '').slice(0, 400)
  });
  try {
    // Apps Script answers a POST with a redirect to the result; fetch follows it.
    const response = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(body),
      redirect: 'follow'
    });
    const answer = JSON.parse(await response.text());
    return json(answer);
  } catch (e) {
    return json({ ok: false, error: 'script' }, 502);
  }
}

export const onRequest = () => json({ ok: false, error: 'method' }, 405);
