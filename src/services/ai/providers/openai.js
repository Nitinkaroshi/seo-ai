'use strict';

const OpenAI = require('openai');

const DEFAULT_MODEL = 'gpt-4o-mini';

async function complete({ apiKey, system, prompt, jsonMode = false, model = DEFAULT_MODEL, temperature = 0.4 }) {
  if (!apiKey) throw new Error('OpenAI API key not configured');
  const client = new OpenAI({ apiKey });

  const messages = [];
  if (system) messages.push({ role: 'system', content: system });
  messages.push({ role: 'user', content: prompt });

  const res = await client.chat.completions.create({
    model,
    temperature,
    messages,
    response_format: jsonMode ? { type: 'json_object' } : undefined,
  });

  const text = res.choices?.[0]?.message?.content || '';
  return {
    text,
    model: res.model || model,
    tokensUsed: res.usage?.total_tokens || 0,
  };
}

module.exports = { complete, DEFAULT_MODEL };
