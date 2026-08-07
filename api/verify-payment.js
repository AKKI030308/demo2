// /api/verify-payment.js
// Runs server-side on Vercel. Never exposed to the browser.
// Env vars needed (set in Vercel Project Settings -> Environment Variables):
//   CASHFREE_APP_ID
//   CASHFREE_SECRET_KEY
//   CASHFREE_ENV            = "PROD" or "TEST"
//   TELEGRAM_BOT_TOKEN      (bot must be admin of the private channel)
//   TELEGRAM_CHANNEL_ID     (e.g. -1001234567890)

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { order_id } = req.query;
  if (!order_id) {
    return res.status(400).json({ error: 'Missing order_id' });
  }

  const isProd = process.env.CASHFREE_ENV === 'PROD';
  const baseUrl = isProd
    ? 'https://api.cashfree.com/pg'
    : 'https://sandbox.cashfree.com/pg';

  try {
    // 1. Verify payment status directly with Cashfree (server-to-server, using secret key)
    const cfResp = await fetch(`${baseUrl}/orders/${order_id}`, {
      method: 'GET',
      headers: {
        'x-client-id': process.env.CASHFREE_APP_ID,
        'x-client-secret': process.env.CASHFREE_SECRET_KEY,
        'x-api-version': '2023-08-01',
        'Content-Type': 'application/json',
      },
    });

    if (!cfResp.ok) {
      return res.status(502).json({ error: 'Could not verify payment with Cashfree' });
    }

    const order = await cfResp.json();

    // order_status is typically "PAID", "ACTIVE", "EXPIRED", "TERMINATED"
    if (order.order_status !== 'PAID') {
      return res.status(402).json({ error: 'Payment not completed', status: order.order_status });
    }

    // OPTIONAL BUT RECOMMENDED: check your own DB here to make sure
    // this order_id hasn't already been used to generate an invite link,
    // so a refreshed success page can't mint a second single-use link.

    // 2. Generate a fresh, single-use Telegram invite link
    const tgResp = await fetch(
      `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/createChatInviteLink`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: process.env.TELEGRAM_CHANNEL_ID,
          member_limit: 1,           // link dies after one join
          expire_date: Math.floor(Date.now() / 1000) + 60 * 30, // 30 min validity
        }),
      }
    );

    const tgData = await tgResp.json();

    if (!tgData.ok) {
      return res.status(502).json({ error: 'Could not create Telegram invite link' });
    }

    // 3. Return only the invite link, only after verified payment
    return res.status(200).json({ inviteLink: tgData.result.invite_link });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Server error' });
  }
}
  
