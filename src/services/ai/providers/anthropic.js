'use strict';

const Anthropic = require('@anthropic-ai/sdk');

const DEFAULT_MODEL = 'claude-sonnet-4-6';

async function complete({ apiKey, system, prompt, jsonMode = false, model = DEFAULT_MODEL, temperature = 0.4 }) {
  if (!apiKey) throw new Error('Anthropic API key not configured');
  const client = new Anthropic({ apiKey });

  const sys = jsonMode
    ? `${system || ''}\n\nRespond with a single valid JSON object. No prose, no code fences.`
    : system;

  const res = await client.messages.create({
    model,
    max_tokens: 2048,
    temperature,
    system: sys,
    messages: [{ role: 'user', content: prompt }],
  });

  const text = (res.content || [])
    .filter((c) => c.type === 'text')
    .map((c) => c.text)
    .join('\n');

  return {
    text,
    model: res.model || model,
    tokensUsed: (res.usage?.input_tokens || 0) + (res.usage?.output_tokens || 0),
  };
}

module.exports = { complete, DEFAULT_MODEL };
