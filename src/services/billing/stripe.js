'use strict';

const Stripe = require('stripe');
const env = require('../../config/env');
const logger = require('../../utils/logger');

let _client = null;

function isEnabled() {
  return Boolean(env.stripe.secretKey);
}

function getClient() {
  if (!isEnabled()) {
    const err = new Error('Stripe is not configured. Set STRIPE_SECRET_KEY in your env.');
    err.status = 503;
    err.code = 'STRIPE_DISABLED';
    throw err;
  }
  if (!_client) {
    _client = new Stripe(env.stripe.secretKey, {
      // Pin a concrete version so behavior doesn't change under us.
      apiVersion: '2024-06-20',
      maxNetworkRetries: 2,
    });
  }
  return _client;
}

function priceIdForPlan(plan) {
  return env.stripe.prices[plan] || '';
}

function planFromPriceId(priceId) {
  for (const [plan, id] of Object.entries(env.stripe.prices)) {
    if (id && id === priceId) return plan;
  }
  return null;
}

// Idempotently fetches/creates a Stripe Customer for the given user. The customer
// id is cached on the User document.
async function ensureCustomer(user) {
  if (user.stripeCustomerId) return user.stripeCustomerId;
  const client = getClient();
  const customer = await client.customers.create({
    email: user.email,
    name: user.name || undefined,
    metadata: { userId: user._id.toString() },
  });
  user.stripeCustomerId = customer.id;
  await user.save();
  return customer.id;
}

async function createCheckoutSession({ user, plan }) {
  const priceId = priceIdForPlan(plan);
  if (!priceId) {
    const err = new Error(`No Stripe price configured for plan "${plan}"`);
    err.status = 400;
    err.code = 'PRICE_UNCONFIGURED';
    throw err;
  }

  const client = getClient();
  const customerId = await ensureCustomer(user);

  return client.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: env.stripe.checkoutSuccessUrl,
    cancel_url: env.stripe.checkoutCancelUrl,
    allow_promotion_codes: true,
    client_reference_id: user._id.toString(),
    metadata: { userId: user._id.toString(), plan },
    subscription_data: { metadata: { userId: user._id.toString(), plan } },
  });
}

async function createPortalSession(user) {
  const client = getClient();
  if (!user.stripeCustomerId) {
    const err = new Error('User has no Stripe customer. Subscribe first.');
    err.status = 400;
    err.code = 'NO_STRIPE_CUSTOMER';
    throw err;
  }
  return client.billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: env.stripe.billingReturnUrl,
  });
}

function constructWebhookEvent(rawBody, signature) {
  if (!env.stripe.webhookSecret) {
    logger.warn('Stripe webhook secret missing — refusing to verify event');
    const err = new Error('webhook secret not configured');
    err.status = 503;
    throw err;
  }
  return getClient().webhooks.constructEvent(rawBody, signature, env.stripe.webhookSecret);
}

module.exports = {
  isEnabled,
  ensureCustomer,
  createCheckoutSession,
  createPortalSession,
  constructWebhookEvent,
  planFromPriceId,
  priceIdForPlan,
};
