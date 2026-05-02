'use strict';

const { GoogleGenerativeAI } = require('@google/generative-ai');

const DEFAULT_MODEL = 'gemini-1.5-flash';

async function complete({ apiKey, system, prompt, jsonMode = false, model = DEFAULT_MODEL, temperature = 0.4 }) {
  if (!apiKey) throw new Error('Gemini API key not configured');
  const genAI = new GoogleGenerativeAI(apiKey);
  const generativeModel = genAI.getGenerativeModel({
    model,
    systemInstruction: system,
    generationConfig: {
      temperature,
      responseMimeType: jsonMode ? 'application/json' : 'text/plain',
    },
  });

  const res = await generativeModel.generateContent(prompt);
  const text = res.response?.text?.() || '';

  return {
    text,
    model,
    tokensUsed: res.response?.usageMetadata?.totalTokenCount || 0,
  };
}

module.exports = { complete, DEFAULT_MODEL };
