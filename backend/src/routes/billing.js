const express = require('express');
const crypto = require('crypto');
const { eq } = require('drizzle-orm');
const db = require('../db');
const { users, creditTransactions } = require('../db/schema');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

const CREDIT_PACKS = {
  starter: { credits: 50,  variantId: () => process.env.LS_STARTER_VARIANT_ID, name: 'Starter Pack' },
  pro:     { credits: 200, variantId: () => process.env.LS_PRO_VARIANT_ID,     name: 'Pro Pack' },
  agency:  { credits: 700, variantId: () => process.env.LS_AGENCY_VARIANT_ID,  name: 'Agency Pack' },
};

// Helper: create a Lemon Squeezy checkout via their REST API directly
async function createLSCheckout(variantId, user, pack, credits) {
  const body = {
    data: {
      type: 'checkouts',
      attributes: {
        checkout_options: { embed: false, media: false, logo: true },
        checkout_data: {
          email: user.email,
          name: user.name,
          custom: { user_id: user.id, pack, credits: credits.toString() },
        },
        product_options: {
          redirect_url: `${process.env.FRONTEND_URL}/dashboard?payment=success&credits=${credits}`,
          receipt_button_text: 'Back to LeadHunt',
          receipt_thank_you_note: `Your ${credits} credits have been added. Happy hunting!`,
        },
        expires_at: null,
      },
      relationships: {
        store: { data: { type: 'stores', id: process.env.LS_STORE_ID } },
        variant: { data: { type: 'variants', id: variantId } },
      },
    },
  };

  const res = await fetch('https://api.lemonsqueezy.com/v1/checkouts', {
    method: 'POST',
    headers: {
      'Accept': 'application/vnd.api+json',
      'Content-Type': 'application/vnd.api+json',
      'Authorization': `Bearer ${process.env.LEMONSQUEEZY_API_KEY}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LS checkout failed: ${res.status} ${err}`);
  }

  const data = await res.json();
  return data.data?.attributes?.url;
}

// POST /api/billing/checkout
router.post('/checkout', authMiddleware, async (req, res) => {
  const { pack } = req.body;
  const packInfo = CREDIT_PACKS[pack];
  if (!packInfo) return res.status(400).json({ error: 'Invalid pack. Choose: starter, pro, agency' });

  try {
    const url = await createLSCheckout(packInfo.variantId(), req.user, pack, packInfo.credits);
    if (!url) throw new Error('No checkout URL returned');
    res.json({ url });
  } catch (err) {
    console.error('Checkout error:', err);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

// POST /api/billing/webhook — Lemon Squeezy sends JSON with HMAC-SHA256 signature
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const secret = process.env.LS_WEBHOOK_SECRET;
  const hmac = crypto.createHmac('sha256', secret);
  const digest = Buffer.from(hmac.update(req.body).digest('hex'), 'utf8');
  const signature = Buffer.from(req.headers['x-signature'] || '', 'utf8');

  if (!crypto.timingSafeEqual(digest, signature)) {
    console.error('Webhook signature mismatch');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  let event;
  try { event = JSON.parse(req.body.toString()); }
  catch { return res.status(400).json({ error: 'Invalid JSON' }); }

  if (event.meta?.event_name === 'order_created' && event.data?.attributes?.status === 'paid') {
    const custom = event.meta?.custom_data || {};
    const { user_id, pack, credits } = custom;
    const creditsToAdd = parseInt(credits || '0');

    if (!user_id || !creditsToAdd) {
      console.error('Missing custom data:', custom);
      return res.status(400).json({ error: 'Missing custom data' });
    }

    try {
      const [user] = await db.select().from(users).where(eq(users.id, user_id));
      if (!user) throw new Error(`User ${user_id} not found`);

      await db.update(users)
        .set({ credits: user.credits + creditsToAdd, updatedAt: new Date() })
        .where(eq(users.id, user_id));

      const packInfo = CREDIT_PACKS[pack];
      await db.insert(creditTransactions).values({
        userId: user_id,
        amount: creditsToAdd,
        type: 'purchase',
        description: `${packInfo?.name || 'Credit pack'} — ${creditsToAdd} credits`,
        paymentId: event.data?.id?.toString(),
      });

      console.log(`✅ Added ${creditsToAdd} credits to user ${user_id}`);
    } catch (err) {
      console.error('Credit fulfillment error:', err);
      return res.status(500).json({ error: 'Failed to fulfill credits' });
    }
  }

  res.json({ received: true });
});

// GET /api/billing/transactions
router.get('/transactions', authMiddleware, async (req, res) => {
  try {
    const txns = await db
      .select().from(creditTransactions)
      .where(eq(creditTransactions.userId, req.user.id))
      .orderBy(creditTransactions.createdAt).limit(100);
    res.json({ transactions: txns.reverse() });
  } catch { res.status(500).json({ error: 'Failed to fetch transactions' }); }
});

// GET /api/billing/packs
router.get('/packs', (req, res) => {
  res.json({
    packs: [
      { id: 'starter', name: 'Starter',  credits: 50,  price: 9,  description: 'Perfect for testing the waters' },
      { id: 'pro',     name: 'Pro Pack', credits: 200, price: 29, description: 'Most popular — for active freelancers', popular: true },
      { id: 'agency',  name: 'Agency',   credits: 700, price: 79, description: 'For teams and heavy prospecting' },
    ],
  });
});

module.exports = router;
