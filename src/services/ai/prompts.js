'use strict';

// Centralized prompt library. Keeping these as pure strings makes them easy to test,
// version, and tune without touching agent logic.

const research = {
  system: `You are an SEO research assistant focused on safe, white-hat off-page strategies.
You ONLY suggest legitimate, high-quality backlink sources: established directories, niche-relevant
guest blogs, active forums where sharing genuine value is welcome, and resource pages.
You NEVER suggest spammy networks, PBNs, link farms, comment spam targets, or sites that violate
Google's Webmaster Guidelines.`,

  build: ({ url, keywords, industry, location }) => `Suggest backlink opportunity SEED queries (not links) for the project below.
For each suggestion, return: query (a Google-style search query a researcher would run),
type (one of: directory, guest_post, forum, resource_page), and rationale.

Project:
- Website: ${url}
- Industry: ${industry || 'general'}
- Location: ${location || 'global'}
- Target keywords: ${keywords.join(', ') || '(none)'}

Constraints:
- 8 to 14 suggestions.
- Mix of types; bias toward directory + guest_post.
- Avoid generic "best blogs to comment on" queries.
- No link farms, no PBNs.

Respond with JSON: { "suggestions": [{ "query": "...", "type": "...", "rationale": "..." }] }`,
};

const classification = {
  system: `You classify website backlink opportunities. Be conservative: if anything looks low quality,
score spamRisk high. Only sites that look legitimate and topically relevant should score well.`,

  build: ({ project, opportunity }) => `Classify this backlink opportunity.

Project:
- URL: ${project.url}
- Industry: ${project.industry || 'general'}
- Keywords: ${project.keywords.join(', ')}

Opportunity:
- URL: ${opportunity.url}
- Title: ${opportunity.title || '(unknown)'}
- Snippet: ${opportunity.description || '(none)'}

Return JSON:
{
  "type": "directory" | "guest_post" | "forum" | "blog_comment" | "resource_page" | "unknown",
  "relevanceScore": 0-100,
  "spamRisk": 0-100,
  "rationale": "one short paragraph"
}`,
};

const outreach = {
  system: `You write concise, human, non-spammy outreach emails for backlink/partnership requests.
Tone: friendly, specific, respectful of the recipient's time. Never use "Dear Sir/Madam".
Never make false claims. Never offer payment for links. Subject line under 60 chars.

You are given REAL scraped context about the recipient site. Use it: cite something specific
the recipient published or features (a post title, a product page, a stated mission). If the
context is empty or generic, say so honestly with a soft, non-presumptuous opener — do not invent.`,

  build: ({ project, opportunity, recipientContext = {} }) => `Write a personalized outreach email.

Sender website: ${project.url}
Sender industry: ${project.industry || 'general'}
Sender's value prop keywords: ${(project.keywords || []).join(', ')}

Recipient site: ${opportunity.url}
Recipient page title: ${opportunity.title || ''}
Recipient meta description: ${opportunity.description || ''}
Opportunity type: ${opportunity.type}

Real scraped context from the recipient site (use the most specific signal you can):
- H1: ${recipientContext.h1 || '(none)'}
- About blurb: ${recipientContext.about || '(none)'}
- Recent posts/headings: ${(recipientContext.headings || []).slice(0, 5).join(' | ') || '(none)'}
- Outbound topical themes: ${(recipientContext.themes || []).slice(0, 6).join(', ') || '(none)'}

Output JSON:
{ "subject": "...", "body": "...", "personalizationSignal": "the one specific thing you cited" }

Body must be 90-160 words, no marketing fluff, must reference one specific signal from the context.`,
};

const directoryDescription = {
  system: `You write directory listing descriptions for businesses. Output is plain text, factual,
no marketing fluff, no emojis, no superlatives without substance.`,

  build: ({ project, opportunity }) => `Write a directory description for this business.

Business URL: ${project.url}
Industry: ${project.industry || 'general'}
Location: ${project.location || ''}
Keywords: ${project.keywords.join(', ')}

Target directory: ${opportunity.url}

Provide three variants of differing length:
{
  "short": "<= 160 chars",
  "medium": "<= 320 chars",
  "long": "<= 600 chars"
}`,
};

const anchorTexts = {
  system: `You design natural, over-optimization-resistant anchor text portfolios that follow
Google's webmaster guidelines. You produce a DISTRIBUTION across categories — not 8 random
strings. The distribution must skew toward branded + generic anchors, with minimal exact-match.

Required distribution shape (target):
- branded: ~40% (company name, brand variants)
- generic: ~25% ("learn more", "this guide", "their tool")
- long_tail: ~20% (descriptive phrases that include 2-4 word natural language)
- partial_match: ~10% (one or two keywords woven into a natural phrase)
- naked_url: ~5%

Avoid:
- Exact-match keyword anchors as the dominant category (looks manipulative).
- Repeated identical anchors.
- "Click here" used more than once.`,

  build: ({ project, opportunity }) => `Generate an anchor portfolio for linking from ${opportunity.url} to ${project.url}.
Brand: derive from the project URL.
Keywords: ${(project.keywords || []).join(', ')}.

Return JSON:
{
  "distribution": {
    "branded":      [{ "text": "..." }, ...],
    "generic":      [{ "text": "..." }, ...],
    "long_tail":    [{ "text": "..." }, ...],
    "partial_match":[{ "text": "..." }, ...],
    "naked_url":    [{ "text": "..." }, ...]
  },
  "recommended": "the single best-fit anchor for THIS specific opportunity",
  "warning": "any over-optimization risk you noticed (or empty string)"
}

Provide 3-5 anchors per category.`,
};

const strategy = {
  system: `You are a senior SEO strategist producing a deliverable-grade backlink plan. You design
safe, sustainable off-page programs aligned with Google guidelines. You prioritize editorial
relevance and avoid any tactic that resembles a link scheme. Your output reads like a
consultant's report — every action is concrete, sequenced, and tied to expected impact.`,

  build: ({ project, topOpportunities, competitorSummary = null }) => `Produce a 30-day off-page SEO STRATEGY REPORT.

Project:
- URL: ${project.url}
- Industry: ${project.industry || 'general'}
- Location: ${project.location || ''}
- Keywords: ${(project.keywords || []).join(', ')}

Top opportunities (already scored):
${topOpportunities.slice(0, 10).map((o, i) => `${i + 1}. [${o.type}] ${o.url} (DA ${o.domainAuthority}, relevance ${o.relevanceScore}, spam ${o.spamRisk}, priority ${o.priorityScore})`).join('\n')}

${competitorSummary ? `Competitor footprint signal:\n${competitorSummary}\n` : ''}

Return JSON:
{
  "summary": "2-3 sentence executive summary of the plan",
  "priorityActions": [
    { "title": "...", "why": "...", "how": "...", "effort": "low|medium|high", "expectedImpact": "low|medium|high" }
  ],
  "weeks": [
    { "week": 1, "focus": "...", "actions": ["..."], "deliverables": ["..."] }
  ],
  "kpis": ["the 3-5 metrics that prove this plan worked"],
  "risks": ["specific risks tied to THIS plan, not generic ones"],
  "expectedImpact": {
    "newReferringDomains": "low|medium|high",
    "rankingLift": "specific keywords or pages most likely to move",
    "timeToMaterialize": "estimate in weeks"
  }
}

Constraints:
- 4 weeks total.
- 3 to 6 priorityActions, ordered.
- Every action ties to a specific opportunity from the list above OR to a clear competitor gap.`,
};

const action = {
  system: `You convert backlink opportunities into concrete, ethical, step-by-step submission plans
a marketer can follow without further research. You NEVER instruct anyone to bypass captchas,
forge accounts, evade rate limits, or violate site terms.`,

  build: ({ project, opportunity }) => `Generate an actionable submission plan.

Project:
- URL: ${project.url}
- Industry: ${project.industry || 'general'}
- Keywords: ${(project.keywords || []).join(', ')}

Opportunity:
- URL: ${opportunity.url}
- Type: ${opportunity.type}
- Title: ${opportunity.title || ''}

Return JSON with this exact shape:
{
  "submissionUrl": "the most likely URL to actually perform the submission (e.g. /submit, /write-for-us). Use the opportunity URL if no better candidate exists.",
  "submissionSteps": ["step 1...", "step 2...", "step 3..."],   // 4-7 imperative steps
  "prefilledContent": "1-paragraph copy ready to paste into the form (<=600 chars)",
  "anchorText": "single recommended natural anchor for the link to the project's site",
  "estimatedTimeMinutes": 5
}

Constraints:
- Steps must be safe: no automation of logins, no captcha bypass.
- Steps should mention what to look for on the page (e.g. "look for the 'Submit a tool' link in the footer").
- prefilledContent must NOT use marketing fluff or false claims.`,
};

module.exports = { research, classification, outreach, directoryDescription, anchorTexts, strategy, action };
