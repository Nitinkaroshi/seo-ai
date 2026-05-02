'use strict';

const { Schema, model } = require('mongoose');
const { encrypt, decrypt } = require('../utils/crypto');

const ApiKeysSchema = new Schema(
  {
    openai: { type: String, default: '' },
    anthropic: { type: String, default: '' },
    gemini: { type: String, default: '' },
  },
  { _id: false },
);

const ProjectSchema = new Schema(
  {
    // Multi-tenancy: every project is owned by exactly one user. All queries that
    // touch projects MUST filter by owner to prevent cross-tenant access.
    owner: { type: Schema.Types.ObjectId, ref: 'User', index: true },

    name: { type: String, required: true, trim: true, maxlength: 200 },
    url: { type: String, required: true, trim: true, maxlength: 2048 },
    keywords: { type: [String], default: [], index: true },
    industry: { type: String, trim: true, default: '', index: true },
    location: { type: String, trim: true, default: '', index: true },

    // User-supplied keys (encrypted at rest). Per-project keys take precedence over env.
    apiKeys: { type: ApiKeysSchema, default: () => ({}) },

    preferredProvider: {
      type: String,
      enum: ['openai', 'anthropic', 'gemini'],
      default: 'openai',
    },

    status: {
      type: String,
      enum: ['draft', 'analyzing', 'ready', 'archived'],
      default: 'draft',
      index: true,
    },

    lastAnalyzedAt: { type: Date },
  },
  { timestamps: true },
);

ProjectSchema.index({ name: 1, createdAt: -1 });
ProjectSchema.index({ owner: 1, createdAt: -1 });

// --- Encryption hooks for apiKeys ---
function encryptKeys(doc) {
  if (!doc || !doc.apiKeys) return;
  for (const k of ['openai', 'anthropic', 'gemini']) {
    if (doc.apiKeys[k] && !doc.apiKeys[k].startsWith('enc:')) {
      doc.apiKeys[k] = 'enc:' + encrypt(doc.apiKeys[k]);
    }
  }
}

ProjectSchema.pre('save', function preSave(next) {
  encryptKeys(this);
  next();
});

ProjectSchema.pre('findOneAndUpdate', function preUpdate(next) {
  const update = this.getUpdate() || {};
  const $set = update.$set || update;
  if ($set.apiKeys) {
    encryptKeys($set);
  }
  next();
});

ProjectSchema.methods.getDecryptedKeys = function getDecryptedKeys() {
  const out = { openai: '', anthropic: '', gemini: '' };
  if (!this.apiKeys) return out;
  for (const k of ['openai', 'anthropic', 'gemini']) {
    const v = this.apiKeys[k];
    if (!v) continue;
    out[k] = v.startsWith('enc:') ? decrypt(v.slice(4)) : v;
  }
  return out;
};

ProjectSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject({ versionKey: false });
  if (obj.apiKeys) {
    obj.apiKeys = {
      openai: obj.apiKeys.openai ? '***' : '',
      anthropic: obj.apiKeys.anthropic ? '***' : '',
      gemini: obj.apiKeys.gemini ? '***' : '',
    };
  }
  return obj;
};

module.exports = model('Project', ProjectSchema);
