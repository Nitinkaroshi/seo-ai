'use strict';

const { Schema, model } = require('mongoose');
const bcrypt = require('bcrypt');
const env = require('../config/env');

const UserSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    name: { type: String, default: '', trim: true, maxlength: 200 },

    plan: {
      type: String,
      enum: ['free', 'pro', 'team', 'enterprise'],
      default: 'free',
      index: true,
    },

    // Stripe-side bookkeeping. Populated lazily on first checkout.
    stripeCustomerId: { type: String, default: '', index: true },
    stripeSubscriptionId: { type: String, default: '' },
    subscriptionStatus: {
      type: String,
      enum: ['', 'incomplete', 'active', 'past_due', 'canceled', 'trialing', 'unpaid'],
      default: '',
    },
    subscriptionRenewsAt: { type: Date },
    subscriptionCanceledAt: { type: Date },

    // Lifetime counters; per-month usage is tracked in the Usage model.
    lifetimeUsage: {
      aiCalls: { type: Number, default: 0 },
      projects: { type: Number, default: 0 },
      opportunities: { type: Number, default: 0 },
    },

    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true },
);

UserSchema.methods.verifyPassword = function verifyPassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

UserSchema.methods.toSafeJSON = function toSafeJSON() {
  const o = this.toObject({ versionKey: false });
  delete o.passwordHash;
  return o;
};

UserSchema.statics.hashPassword = async function hashPassword(plain) {
  return bcrypt.hash(plain, env.auth.bcryptRounds);
};

module.exports = model('User', UserSchema);
