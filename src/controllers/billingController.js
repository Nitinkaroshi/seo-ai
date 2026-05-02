'use strict';

const Joi = require('joi');
const stripeSvc = require('../services/billing/stripe');
const { User, Usage } = require('../models');
const env = require('../config/env');
const logger = require('../utils/logger');

const checkoutSchema = Joi.object({
  plan: Joi.string().valid('pro', 'team').required(),
});

async function createCheckout(req, res) {
  if (!stripeSvc.isEnabled()) {
    return res.status(503).json({ error: 'STRIPE_DISABLED', message: 'Billing is not configured.' });
  }
  const session = await stripeSvc.createCheckoutSession({ user: req.user, plan: req.body.plan });
  res.json({ id: session.id, url: session.url });
}

async function openPortal(req, res) {
  if (!stripeSvc.isEnabled()) {
    return res.status(503).json({ error: 'STRIPE_DISABLED', message: 'Billing is not configured.' });
  }
  const session = await stripeSvc.createPortalSession(req.user);
  res.json({ url: session.url });
}

async function getStatus(req, res) {
  const user = req.user;
  const tier = env.plan.tiers[user.plan] || env.plan.tiers.free;
  const usage = await Usage.findOne({ user: user._id, period: Usage.currentPeriod() }).lean();
  res.json({
    plan: user.plan,
    subscriptionStatus: user.subscriptionStatus,
    subscriptionRenewsAt: user.subscriptionRenewsAt,
    limits: tier,
    usage: usage || { period: Usage.currentPeriod(), aiCalls: 0, projectsCreated: 0 },
  });
}

// --- Webhook handler ---
// Stripe sends events with a signature header; we verify them using the raw body.
// The route mounts a raw-body parser specifically for this endpoint.
async function handleWebhook(req, res) {
  let event;
  try {
    event = stripeSvc.constructWebhookEvent(req.body, req.headers['stripe-signature']);
  } catch (err) {
    logger.warn({ err: err.message }, 'webhook signature failed');
    return res.status(400).send(`Webhook signature verification failed: ${err.message}`);
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        const userId = session.metadata?.userId || session.client_reference_id;
        const plan = session.metadata?.plan || 'pro';
        if (userId) {
          await User.findByIdAndUpdate(userId, {
            $set: {
              plan,
              stripeCustomerId: session.customer,
              stripeSubscriptionId: session.subscription,
              subscriptionStatus: 'active',
            },
          });
        }
        break;
      }
      case 'customer.subscription.updated':
      case 'customer.subscription.created': {
        const sub = event.data.object;
        const priceId = sub.items?.data?.[0]?.price?.id;
        const plan = stripeSvc.planFromPriceId(priceId) || sub.metadata?.plan || 'free';
        await User.updateOne(
          { stripeCustomerId: sub.customer },
          {
            $set: {
              plan,
              stripeSubscriptionId: sub.id,
              subscriptionStatus: sub.status,
              subscriptionRenewsAt: sub.current_period_end ? new Date(sub.current_period_end * 1000) : undefined,
              subscriptionCanceledAt: sub.canceled_at ? new Date(sub.canceled_at * 1000) : undefined,
            },
          },
        );
        break;
      }
      case 'customer.subscription.deleted': {
        const sub = event.data.object;
        await User.updateOne(
          { stripeCustomerId: sub.customer },
          {
            $set: {
              plan: 'free',
              subscriptionStatus: 'canceled',
              subscriptionCanceledAt: new Date(),
            },
          },
        );
        break;
      }
      case 'invoice.payment_failed': {
        const invoice = event.data.object;
        await User.updateOne(
          { stripeCustomerId: invoice.customer },
          { $set: { subscriptionStatus: 'past_due' } },
        );
        break;
      }
      default:
        logger.debug({ type: event.type }, 'unhandled stripe event');
    }
  } catch (err) {
    logger.error({ err: err.message, type: event.type }, 'webhook processing failed');
    // Return 200 anyway so Stripe doesn't retry indefinitely on application bugs.
    // Real errors get logged + alerted.
  }

  res.json({ received: true });
}

module.exports = {
  schemas: { checkoutSchema },
  createCheckout, openPortal, getStatus, handleWebhook,
};
