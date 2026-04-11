import express, { Router } from 'express';
import { body, validationResult } from 'express-validator';
import Stripe from 'stripe';
import crypto from 'crypto';
import { PrismaClient } from '@prisma/client';
import { authenticate, requireRole } from '../middleware/auth';
import { Role } from '@prisma/client';
import { sendCodeEmail } from '../services/email';
import { paymentCurrencyOrDefault } from '../config/paymentCurrency';

const router = Router();

const DEFAULT_PRICE_CENTS_FALLBACK = process.env.DEFAULT_PRICE_CENTS || '29999';
const DEFAULT_PAYMENT_CURRENCY_FALLBACK = process.env.PAYMENT_CURRENCY || 'zar';

const prisma = new PrismaClient();

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

async function getSetting(key: string, defaultValue: string): Promise<string> {
  const s = await prisma.systemSettings.findUnique({ where: { key } });
  return s?.value ?? defaultValue;
}

router.get('/pricing', async (_req, res) => {
  const priceCentsRaw = await getSetting('default_price_cents', DEFAULT_PRICE_CENTS_FALLBACK);
  let priceCents = parseInt(priceCentsRaw, 10);
  if (!Number.isFinite(priceCents) || priceCents < 0) {
    priceCents = parseInt(DEFAULT_PRICE_CENTS_FALLBACK, 10);
  }
  const currency = paymentCurrencyOrDefault(
    await getSetting('payment_currency', DEFAULT_PAYMENT_CURRENCY_FALLBACK),
  );
  res.json({ priceCents, currency });
});

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += chars[crypto.randomInt(0, chars.length)];
  }
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

router.post('/create-checkout', authenticate, async (req, res) => {
  const paymentsEnabled = await getSetting('payments_enabled', 'true');
  if (paymentsEnabled !== 'true') {
    return res.status(400).json({ error: 'Payments are currently disabled' });
  }

  if (!stripe) {
    return res.status(503).json({ error: 'Payment system not configured' });
  }

  const { quantity = 1, successUrl, cancelUrl } = req.body;
  const priceCents = parseInt(await getSetting('default_price_cents', DEFAULT_PRICE_CENTS_FALLBACK), 10);
  const currency = paymentCurrencyOrDefault(
    await getSetting('payment_currency', DEFAULT_PAYMENT_CURRENCY_FALLBACK),
  );

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency,
          product_data: {
            name: 'Soulful Sensory Lab - Sensory Profile',
            description: `${quantity} questionnaire access code(s)`,
            images: [],
          },
          unit_amount: priceCents,
        },
        quantity,
      },
    ],
    mode: 'payment',
    success_url: successUrl || `${process.env.FRONTEND_URL}/dashboard?payment=success`,
    cancel_url: cancelUrl || `${process.env.FRONTEND_URL}/purchase`,
    client_reference_id: `${req.user!.userId}:${quantity}`,
    customer_email: req.user!.email,
  });

  res.json({ url: session.url, sessionId: session.id });
});

export async function webhookHandler(req: express.Request, res: express.Response) {
  if (!stripe) {
    return res.status(503).send();
  }

  const sig = req.headers['stripe-signature'];
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return res.status(500).send('Webhook not configured');
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig as string, webhookSecret);
  } catch (err: any) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const ref = session.client_reference_id;
    if (!ref) return res.status(200).send();

    const [userId, qtyStr] = ref.split(':');
    const quantity = parseInt(qtyStr || '1', 10);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(200).send();

    const defaultAssessments = await prisma.systemSettings
      .findUnique({ where: { key: 'default_assessments' } })
      .then((s) => s?.value ?? JSON.stringify(['sensory', 'sentiment']));

    const codes: string[] = [];
    for (let i = 0; i < quantity; i++) {
      let code = generateCode();
      while (await prisma.accessCode.findUnique({ where: { code } })) {
        code = generateCode();
      }
      await prisma.accessCode.create({
        data: { code, userId: user.id, assessmentsJson: defaultAssessments },
      });
      codes.push(code);
    }

    await sendCodeEmail(user.email, codes);
  }

  res.status(200).send();
}

router.post('/admin-checkout', authenticate, requireRole(Role.ADMIN), async (req, res) => {
  const { priceCents, quantity, successUrl, cancelUrl } = req.body;

  if (!stripe) {
    return res.status(503).json({ error: 'Payment system not configured' });
  }

  const currency = paymentCurrencyOrDefault(
    await getSetting('payment_currency', DEFAULT_PAYMENT_CURRENCY_FALLBACK),
  );
  const resolvedCents = parseInt(
    String(priceCents ?? (await getSetting('default_price_cents', DEFAULT_PRICE_CENTS_FALLBACK))),
    10,
  );
  const unitAmount = Number.isFinite(resolvedCents) && resolvedCents >= 0
    ? resolvedCents
    : parseInt(DEFAULT_PRICE_CENTS_FALLBACK, 10);

  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency,
          product_data: {
            name: 'Soulful Sensory Lab - Bulk Codes',
            description: `${quantity} access codes`,
          },
          unit_amount: unitAmount,
        },
        quantity: quantity || 1,
      },
    ],
    mode: 'payment',
    success_url: successUrl || `${process.env.FRONTEND_URL}/admin/codes?payment=success`,
    cancel_url: cancelUrl || `${process.env.FRONTEND_URL}/admin/codes`,
  });

  res.json({ url: session.url });
});

export { router as paymentsRouter };
