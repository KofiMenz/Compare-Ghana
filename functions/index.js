const { onRequest } = require('firebase-functions/v2/https');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { defineSecret } = require('firebase-functions/params');
const admin = require('firebase-admin');
const express = require('express');

admin.initializeApp();
const db = admin.firestore();

/* ------------------------------------------------------------------ */
/* Secrets — set with: firebase functions:secrets:set <NAME>           */
/* NEVER commit these values. They stay server-side only.              */
/* ------------------------------------------------------------------ */
const PAYSTACK_SECRET_KEY = defineSecret('PAYSTACK_SECRET_KEY');
const PAYSTACK_PUBLIC_KEY = defineSecret('PAYSTACK_PUBLIC_KEY');
const HUBTEL_CLIENT_ID = defineSecret('HUBTEL_CLIENT_ID');
const HUBTEL_CLIENT_SECRET = defineSecret('HUBTEL_CLIENT_SECRET');
const HUBTEL_MERCHANT_ACCOUNT = defineSecret('HUBTEL_MERCHANT_ACCOUNT');

const app = express();
app.use(express.json());

// Allow the mobile app (and web) to call these endpoints.
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

function recordPayment(data) {
  return db
    .collection('payments')
    .doc(data.reference)
    .set({ ...data, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true })
    .catch((e) => console.error('payment record failed', e));
}

/**
 * On successful verification, create an order in Firestore from the
 * metadata stored at initialise time. Orders can therefore only be created
 * by the backend after a real payment — never by the client.
 */
async function createOrderFromPayment(reference, provider, amountGhs, metadata) {
  try {
    if (!metadata.productId || !metadata.shopId) return;
    let shopOwnerId = null;
    try {
      const shopSnap = await db.collection('shops').doc(metadata.shopId).get();
      shopOwnerId = shopSnap.data()?.ownerId ?? null;
    } catch {}
    await db.collection('orders').add({
      shopOwnerId,
      productId: metadata.productId,
      productName: metadata.productName ?? 'Product',
      shopId: metadata.shopId,
      shopName: metadata.shopName ?? 'Shop',
      userId: metadata.userId ?? null,
      userName: metadata.userName ?? null,
      userPhone: metadata.userPhone ?? null,
      amount: amountGhs,
      currency: 'GHS',
      provider,
      paymentReference: reference,
      status: 'paid',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  } catch (e) {
    console.error('order creation failed', e);
  }
}

/* ------------------------------ Paystack --------------------------- */

app.post('/payments/paystack/initialize', async (req, res) => {
  try {
    const { amountGhs, email, metadata = {} } = req.body ?? {};
    const amount = Math.round(Number(amountGhs) * 100); // pesewas
    if (!amount || amount <= 0 || !email) {
      return res.status(400).json({ error: 'amountGhs and email are required' });
    }
    const r = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY.value()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        amount,
        currency: 'GHS',
        metadata: { ...metadata, provider: 'paystack' },
      }),
    });
    const data = await r.json();
    if (!data.status) {
      return res.status(502).json({ error: data.message ?? 'Paystack error' });
    }
    await recordPayment({
      reference: data.data.reference,
      provider: 'paystack',
      amountGhs: Number(amountGhs),
      email,
      status: 'pending',
      metadata,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    res.json({
      reference: data.data.reference,
      authorization_url: data.data.authorization_url,
      access_code: data.data.access_code,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal error' });
  }
});

app.post('/payments/paystack/verify', async (req, res) => {
  try {
    const { reference } = req.body ?? {};
    if (!reference) return res.status(400).json({ error: 'reference is required' });
    const r = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY.value()}` },
    });
    const data = await r.json();
    if (!data.status) {
      return res.status(502).json({ error: data.message ?? 'Paystack verify failed' });
    }
    const tx = data.data;
    const status =
      tx.status === 'success' ? 'success' : tx.status === 'failed' || tx.status === 'abandoned' ? 'failed' : 'pending';
    await recordPayment({
      reference,
      provider: 'paystack',
      status,
      amountGhs: tx.amount / 100,
      verifiedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    if (status === 'success') {
      await createOrderFromPayment(reference, 'paystack', tx.amount / 100, tx.metadata ?? {});
    }
    res.json({
      reference,
      status,
      amount: tx.amount / 100,
      currency: tx.currency,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal error' });
  }
});

/* ------------------------------- Hubtel ---------------------------- */

function hubtelAuthHeader() {
  return 'Basic ' + Buffer.from(`${HUBTEL_CLIENT_ID.value()}:${HUBTEL_CLIENT_SECRET.value()}`).toString('base64');
}

app.post('/payments/hubtel/initialize', async (req, res) => {
  try {
    const { amountGhs, email, metadata = {} } = req.body ?? {};
    const amount = Number(amountGhs);
    if (!amount || amount <= 0) {
      return res.status(400).json({ error: 'amountGhs is required' });
    }
    const clientReference = `CG-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const merchant = HUBTEL_MERCHANT_ACCOUNT.value();
    const r = await fetch(
      `https://api.hubtel.com/v1/merchantaccount/merchants/${merchant}/receive/mobilemoney`,
      {
        method: 'POST',
        headers: {
          Authorization: hubtelAuthHeader(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          clientReference,
          amount,
          description: `Compare Ghana — ${metadata.productName ?? 'purchase'}`,
          callbackUrl: metadata.callbackUrl,
          returnUrl: metadata.returnUrl,
          cancellationUrl: metadata.cancellationUrl,
        }),
      },
    );
    const data = await r.json();
    if (data.ResponseCode !== '0000' && data.ResponseCode !== '0001') {
      return res.status(502).json({ error: data.Message ?? 'Hubtel error' });
    }
    const checkoutUrl = data?.data?.checkoutUrl ?? data?.checkoutUrl;
    if (!checkoutUrl) {
      return res.status(502).json({ error: 'Hubtel did not return a checkout URL' });
    }
    await recordPayment({
      reference: clientReference,
      provider: 'hubtel',
      amountGhs: amount,
      email,
      status: 'pending',
      metadata,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    res.json({ checkoutUrl, clientReference });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal error' });
  }
});

app.post('/payments/hubtel/verify', async (req, res) => {
  try {
    const { reference } = req.body ?? {};
    if (!reference) return res.status(400).json({ error: 'reference is required' });
    const merchant = HUBTEL_MERCHANT_ACCOUNT.value();
    const r = await fetch(
      `https://api.hubtel.com/v1/merchantaccount/merchants/${merchant}/transactions/${encodeURIComponent(reference)}/status`,
      { headers: { Authorization: hubtelAuthHeader() } },
    );
    const data = await r.json();
    // Hubtel ResponseCode: 0000 = success, 0001 = pending, others = failed.
    const code = data?.ResponseCode ?? data?.data?.ResponseCode;
    const status = code === '0000' ? 'success' : code === '0001' ? 'pending' : 'failed';
    await recordPayment({
      reference,
      provider: 'hubtel',
      status,
      verifiedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    if (status === 'success') {
      const paySnap = await db.collection('payments').doc(reference).get();
      const meta = paySnap.data()?.metadata ?? {};
      const amount = data?.data?.Amount ?? data?.Amount ?? paySnap.data()?.amountGhs ?? 0;
      await createOrderFromPayment(reference, 'hubtel', Number(amount), meta);
    }
    res.json({
      reference,
      status,
      amount: data?.data?.Amount ?? data?.Amount,
      currency: 'GHS',
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Internal error' });
  }
});

/* ------------------------------ Health ----------------------------- */

app.get('/health', (req, res) => res.json({ ok: true, service: 'compare-ghana-api' }));

const secrets = [
  PAYSTACK_SECRET_KEY,
  PAYSTACK_PUBLIC_KEY,
  HUBTEL_CLIENT_ID,
  HUBTEL_CLIENT_SECRET,
  HUBTEL_MERCHANT_ACCOUNT,
];

exports.api = onRequest({ secrets }, app);

/* ------------------- Enquiry → push notification -------------------- */

/**
 * When a customer sends a shopping enquiry, push-notify the shop owner
 * via the Expo push service (tokens stored on users/{uid}.pushToken).
 */
exports.onEnquiryCreated = onDocumentCreated('enquiries/{enquiryId}', async (event) => {
  const enquiry = event.data?.data();
  if (!enquiry?.shopId) return;
  try {
    const shopSnap = await db.collection('shops').doc(enquiry.shopId).get();
    const ownerId = shopSnap.data()?.ownerId;
    if (!ownerId) return;
    const userSnap = await db.collection('users').doc(ownerId).get();
    const token = userSnap.data()?.pushToken;
    if (!token) return;
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: token,
        sound: 'default',
        title: 'New enquiry on Compare Ghana',
        body: `${enquiry.userName ?? 'A customer'} asked about ${enquiry.productName ?? 'your product'}.`,
        data: { enquiryId: event.params.enquiryId, shopId: enquiry.shopId },
      }),
    });
  } catch (e) {
    console.error('enquiry push failed', e);
  }
});
