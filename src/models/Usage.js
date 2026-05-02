'use strict';

const { Schema, model } = require('mongoose');

// Per-user, per-month usage bucket. Updated atomically via $inc so workers and
// API handlers can both increment without conflicts.
const UsageSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    period: { type: String, required: true }, // e.g. "2026-05"

    aiCalls: { type: Number, default: 0 },
    aiTokens: { type: Number, default: 0 },
    projectsCreated: { type: Number, default: 0 },
    opportunitiesGenerated: { type: Number, default: 0 },
    outreachGenerated: { type: Number, default: 0 },

    breakdown: {
      research: { type: Number, default: 0 },
      classification: { type: Number, default: 0 },
      content: { type: Number, default: 0 },
      strategy: { type: Number, default: 0 },
      action: { type: Number, default: 0 },
      competitor: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

UsageSchema.index({ user: 1, period: 1 }, { unique: true });

function currentPeriod(date = new Date()) {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

UsageSchema.statics.currentPeriod = currentPeriod;

UsageSchema.statics.increment = async function increment(userId, fields, agentName) {
  const inc = { ...fields };
  if (agentName) inc[`breakdown.${agentName}`] = (inc[`breakdown.${agentName}`] || 0) + 1;

  return this.findOneAndUpdate(
    { user: userId, period: currentPeriod() },
    { $inc: inc, $setOnInsert: { user: userId, period: currentPeriod() } },
    { upsert: true, new: true },
  );
};

module.exports = model('Usage', UsageSchema);
