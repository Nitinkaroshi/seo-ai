'use strict';

const { Schema, model } = require('mongoose');

const OutreachSchema = new Schema(
  {
    project: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    opportunity: { type: Schema.Types.ObjectId, ref: 'Opportunity', required: true, index: true },

    kind: {
      type: String,
      enum: ['outreach_email', 'directory_description', 'forum_intro', 'anchor_texts'],
      required: true,
    },

    subject: { type: String, default: '' },
    body: { type: String, default: '' },
    anchorTexts: { type: [String], default: [] },

    provider: { type: String, enum: ['openai', 'anthropic', 'gemini'], required: true },
    model: { type: String, default: '' },

    // Human-in-the-loop: nothing leaves the system without explicit approval.
    status: {
      type: String,
      enum: ['draft', 'pending_review', 'approved', 'sent_simulated', 'rejected'],
      default: 'pending_review',
      index: true,
    },

    reviewedBy: { type: String, default: '' },
    reviewedAt: { type: Date },
    notes: { type: String, default: '' },

    tokensUsed: { type: Number, default: 0 },
  },
  { timestamps: true },
);

OutreachSchema.index({ project: 1, status: 1, createdAt: -1 });

module.exports = model('Outreach', OutreachSchema);
