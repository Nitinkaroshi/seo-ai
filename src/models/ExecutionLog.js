'use strict';

const { Schema, model } = require('mongoose');

const ExecutionLogSchema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', index: true },
    opportunity: { type: Schema.Types.ObjectId, ref: 'Opportunity', index: true },

    action: { type: String, required: true, index: true },
    queue: { type: String, default: '' },
    jobId: { type: String, default: '' },

    status: {
      type: String,
      enum: ['queued', 'running', 'success', 'failed', 'skipped'],
      default: 'queued',
      index: true,
    },

    durationMs: { type: Number },
    error: { type: String },
    payload: { type: Schema.Types.Mixed },
    result: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);

ExecutionLogSchema.index({ project: 1, createdAt: -1 });
ExecutionLogSchema.index({ action: 1, status: 1, createdAt: -1 });

module.exports = model('ExecutionLog', ExecutionLogSchema);
