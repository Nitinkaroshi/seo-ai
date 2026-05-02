'use strict';

// Eval harness. Loads each case file in evals/cases/, runs the named agent
// against the input, and applies declarative assertions. Designed to detect
// regressions when prompts or models change. Run with `npm run eval`.
//
// Usage:
//   OPENAI_API_KEY=... node evals/run.js          # run all cases
//   OPENAI_API_KEY=... node evals/run.js anchor*  # filter by glob

require('dotenv').config();

const fs = require('fs');
const path = require('path');
const { connectMongo, disconnectMongo } = require('../src/config/db');
const agents = require('../src/services/agents');

const CASES_DIR = path.resolve(__dirname, 'cases');

function getByPath(obj, dotted) {
  if (!dotted) return obj;
  return dotted.split('.').reduce((acc, k) => (acc == null ? acc : acc[k]), obj);
}

function wordCount(s) {
  return String(s).trim().split(/\s+/).filter(Boolean).length;
}

const ASSERTIONS = {
  hasKey: (out, a) => {
    const v = getByPath(out, a.path);
    if (v == null) return `missing key: ${a.path}`;
    if (a.minLength != null && (typeof v === 'string' || Array.isArray(v))) {
      if (v.length < a.minLength) return `${a.path} length ${v.length} < ${a.minLength}`;
    }
    return null;
  },
  minLength: (out, a) => {
    const v = getByPath(out, a.path);
    if (v == null) return `missing: ${a.path}`;
    if ((typeof v === 'string' ? v.length : v.length) < a.min) {
      return `${a.path} too short (${v.length} < ${a.min})`;
    }
    return null;
  },
  maxLength: (out, a) => {
    const v = getByPath(out, a.path);
    if (v == null) return null;
    if ((typeof v === 'string' ? v.length : v.length) > a.max) {
      return `${a.path} too long (${v.length} > ${a.max})`;
    }
    return null;
  },
  numberInRange: (out, a) => {
    const v = Number(getByPath(out, a.path));
    if (!Number.isFinite(v)) return `${a.path} not a number`;
    if (v < a.min || v > a.max) return `${a.path} out of range (${v} not in ${a.min}..${a.max})`;
    return null;
  },
  wordCountInRange: (out, a) => {
    const v = getByPath(out, a.path);
    const n = wordCount(v || '');
    if (n < a.min || n > a.max) return `${a.path} word count out of range (${n} not in ${a.min}..${a.max})`;
    return null;
  },
  noBannedPhrases: (out, a) => {
    const raw = getByPath(out, a.path);
    const text = Array.isArray(raw) ? raw.join('\n') : String(raw || '');
    const lower = text.toLowerCase();
    for (const phrase of a.phrases || []) {
      if (lower.includes(phrase.toLowerCase())) {
        return `${a.path} contains banned phrase: "${phrase}"`;
      }
    }
    return null;
  },
  noExactMatchDominance: (out, a) => {
    const dist = getByPath(out, 'distribution') || {};
    const all = Object.values(dist).flat().map((x) => (x?.text || '').toLowerCase());
    const hits = all.filter((t) => t === a.keyword.toLowerCase()).length;
    if (hits > a.maxOccurrences) {
      return `exact-match keyword "${a.keyword}" appears ${hits}× (max ${a.maxOccurrences})`;
    }
    return null;
  },
};

function applyAssertions(out, list) {
  const failures = [];
  for (const a of list) {
    const fn = ASSERTIONS[a.type];
    if (!fn) {
      failures.push(`unknown assertion type: ${a.type}`);
      continue;
    }
    const fail = fn(out, a);
    if (fail) failures.push(fail);
  }
  return failures;
}

async function runAgent(name, input) {
  // input is a raw object — agents normally consume Mongoose docs but the
  // properties they touch (url, keywords, industry, type, title, description)
  // are present on plain objects too.
  const project = { ...input.project, getDecryptedKeys: () => ({ openai: process.env.OPENAI_API_KEY || '' }) };
  const opportunity = input.opportunity;

  const [className, method] = name.split('.');
  const Cls = agents[className];
  if (!Cls) throw new Error(`Unknown agent: ${className}`);
  const inst = new Cls();
  if (typeof inst[method] !== 'function') throw new Error(`Unknown method: ${name}`);
  return inst[method]({ project, opportunity });
}

function matchFilter(name, glob) {
  if (!glob) return true;
  const re = new RegExp('^' + glob.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$');
  return re.test(name);
}

async function main() {
  const filter = process.argv[2];
  const files = fs.readdirSync(CASES_DIR).filter((f) => f.endsWith('.json'));
  const cases = files.map((f) => JSON.parse(fs.readFileSync(path.join(CASES_DIR, f), 'utf8')));

  await connectMongo().catch(() => null);

  let passed = 0;
  let failed = 0;
  const results = [];

  for (const c of cases) {
    if (!matchFilter(c.name, filter)) continue;
    process.stdout.write(`▶ ${c.name} ... `);
    try {
      const out = await runAgent(c.agent, c.input);
      const failures = applyAssertions(out, c.assertions || []);
      if (failures.length === 0) {
        console.log('PASS');
        passed += 1;
        results.push({ case: c.name, status: 'pass' });
      } else {
        console.log('FAIL');
        failures.forEach((f) => console.log(`    × ${f}`));
        failed += 1;
        results.push({ case: c.name, status: 'fail', failures });
      }
    } catch (err) {
      console.log(`ERROR (${err.message})`);
      failed += 1;
      results.push({ case: c.name, status: 'error', error: err.message });
    }
  }

  console.log(`\n${passed}/${passed + failed} cases passed`);
  await disconnectMongo().catch(() => null);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
