'use strict';

const { Schema, model } = require('mongoose');

// AgentTrace records a single agent invocation. Multiple traces sharing a
// `correlationId` represent one logical workflow (e.g. analyze -> classify -> action).
// This is the data backbone for the workflow inspector + eval harness.
const AgentTraceSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    correlationId: { type: String, required: true, index: true },

    agent: {
      type: String,
      enum: ['research', 'classification', 'content', 'strategy', 'action', 'competitor'],
      required: true,
      index: true,
    },
    step: { type: String, default: '' },

    provider: { type: String, default: '' },
    model: { type: String, default: '' },

    input: { type: Schema.Types.Mixed },
    output: { type: Schema.Types.Mixed },

    status: {
      type: String,
      enum: ['ok', 'error', 'skipped'],
      default: 'ok',
      index: true,
    },
    error: { type: String, default: '' },

    durationMs: { type: Number, default: 0 },
    tokensUsed: { type: Number, default: 0 },
    fromCache: { type: Boolean, default: false },
  },
  { timestamps: true },
);

AgentTraceSchema.index({ project: 1, correlationId: 1, createdAt: 1 });
AgentTraceSchema.index({ user: 1, createdAt: -1 });

module.exports = model('AgentTrace', AgentTraceSchema);
