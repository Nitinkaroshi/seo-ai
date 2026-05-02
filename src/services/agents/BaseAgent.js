'use strict';

const crypto = require('crypto');
const logger = require('../../utils/logger');
const aiClient = require('../ai/aiClient');
const { AgentTrace } = require('../../models');

// Base class for AI agents. Each agent is a small, isolated unit:
//   input  -> validate -> build prompt -> call provider -> parse -> validate output
// Agents do NOT touch the database except via this base class's tracing, which
// records every invocation under a correlationId so workflows are inspectable.
class BaseAgent {
  constructor(name) {
    this.name = name;
    this.log = logger.child({ agent: name });
  }

  // Optional context: { project, correlationId, step }. When project is provided
  // we capture a trace row regardless of success/failure. Tracing is best-effort —
  // a trace failure must never break the calling agent.
  async runJson(opts) {
    return this.#runWithTrace('json', opts);
  }

  async runText(opts) {
    return this.#runWithTrace('text', opts);
  }

  async #runWithTrace(mode, { project, system, prompt, temperature = 0.2, correlationId, step = '' }) {
    const start = Date.now();
    const cid = correlationId || crypto.randomUUID();

    let out;
    let status = 'ok';
    let error = '';
    try {
      out = mode === 'json'
        ? await aiClient.completeJson({ project, system, prompt, temperature })
        : await aiClient.complete({ project, system, prompt, temperature });
      this.log.debug({ provider: out.provider, model: out.model, ms: Date.now() - start }, 'agent ok');
    } catch (err) {
      status = 'error';
      error = err.message;
      this.log.warn({ err: err.message }, 'agent failed');
      this.#trace({ project, cid, step, mode, system, prompt, status, error, ms: Date.now() - start });
      throw err;
    }

    this.#trace({
      project,
      cid,
      step,
      mode,
      system,
      prompt,
      status,
      error,
      ms: Date.now() - start,
      out,
    });

    return { ...out, correlationId: cid };
  }

  #trace({ project, cid, step, mode, system, prompt, status, error, ms, out }) {
    if (!project?._id) return; // tracing requires a project context
    const inputPreview = {
      mode,
      systemPreview: (system || '').slice(0, 240),
      promptPreview: (prompt || '').slice(0, 600),
    };
    const outputPreview = out && {
      provider: out.provider,
      textPreview: (out.text || '').slice(0, 1200),
      json: out.json,
    };

    AgentTrace.create({
      user: project.owner,
      project: project._id,
      correlationId: cid,
      agent: this.name,
      step,
      provider: out?.provider || '',
      model: out?.model || '',
      input: inputPreview,
      output: outputPreview,
      status,
      error,
      durationMs: ms,
      tokensUsed: out?.tokensUsed || 0,
      fromCache: !!out?.fromCache,
    }).catch((err) => this.log.warn({ err: err.message }, 'trace persist failed'));
  }
}

module.exports = BaseAgent;
