// POST /api/tg: Telegram webhook for the buttons under each enquiry («Качественный лид», «Заблокировать IP»).
// Telegram gets its answer at once; the Apps Script of the Google Sheet does the work in the background.
// The script checks the webhook secret that Telegram sends in X-Telegram-Bot-Api-Secret-Token, and the chat.
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxl3h4nm9hB8_vaYz-DWH2JznKNvJ5HOxbrDtpi2dyqqh3F_4-j4dIsbf_35EMG5X_SrQ/exec';

export async function onRequestPost({ request, waitUntil }) {
  const secret = request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '';
  let update = null;
  try { update = await request.json(); } catch (e) { /* not an update */ }
  if (secret && update && update.callback_query) {
    waitUntil(fetch(SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'tg', tg_secret: secret, update }),
      redirect: 'follow'
    }).catch(() => null));
  }
  return new Response('ok');
}

export const onRequest = () => new Response('ok');
