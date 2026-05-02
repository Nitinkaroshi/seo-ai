# Cold Outreach Scripts — Digital Marketing Agencies

**Target persona:** owner / head of SEO at a digital marketing agency, 5-50 employees, runs off-page SEO for multiple clients. Pain: link-building team is the bottleneck; clients want faster reporting; outreach reply rates are dropping.

**Goal of sequence:** book a 15-minute demo. Not a sale, not a pitch. Curiosity → demo.

**Structure:** 4 emails over 12 days. Stop on reply. Stop on opt-out. Personalize email 1 line 1 — never send untouched.

---

## Email 1 — Day 0 (the opener)

**Subject lines (A/B):**
- A: `quick question about {{agency_name}}'s link-building ops`
- B: `how is {{agency_name}} handling outreach in 2026?`

**Body:**

> Hi {{first_name}},
>
> I noticed {{agency_name}} runs off-page campaigns for {{client_industry}} clients — saw the case study on {{specific_url_or_post}}.
>
> Quick question: with reply rates on cold outreach down ~40% over the last 18 months, how is your team adapting? Are you templating harder, or going more bespoke per prospect?
>
> Asking because I built SEO-AI — it's a co-pilot for off-page SEO that drafts personalized outreach using real scraped recipient context (not Mailmerge templates) and produces step-by-step submission plans. Agencies are using it to ship 3-5× more outreach per analyst without diluting quality.
>
> Worth a 15-min look? I can show what it'd produce for one of your live clients (no sales pitch, just the output).
>
> {{your_name}}

**Personalization required:** `{{specific_url_or_post}}` — must reference an actual case study, blog post, or service page. If you can't find one in 60 seconds, deprioritize the prospect.

---

## Email 2 — Day 4 (the value drop)

**Subject (reply to the same thread):** _re: quick question about {{agency_name}}'s link-building ops_

**Body:**

> Hi {{first_name}},
>
> Following up — figured I'd just send the thing instead of asking again.
>
> I ran SEO-AI against {{agency_clients_likely_keyword}} as a sample. Output (one of 18 ranked opportunities):
>
> ```
> g2.com/categories/{{relevant_category}}
>   DA 92 · Relevance 88 · Spam 8 · Priority 76
>   Action plan (6 steps, ~6 min): claim listing → fill product info → tag categories → ...
>   Recommended anchor: "{{client_brand}}"
> ```
>
> If this looks useful, the demo is 15 min and I'll run it on a real client URL of yours. If not — happy to leave you alone, just hit reply with "not now."
>
> {{your_name}}

**Personalization required:** swap `{{relevant_category}}` and `{{agency_clients_likely_keyword}}` based on the agency's portfolio. The sample output is the magic — never send a generic version.

---

## Email 3 — Day 8 (the soft pivot)

**Subject (new thread):** `is link-building still the agency bottleneck?`

**Body:**

> {{first_name}} — last note, promise.
>
> Two things I keep hearing from agency owners this quarter:
>
> 1. Link-building has the worst hours-to-revenue ratio of any service line.
> 2. Clients want monthly progress reports that don't take half a day to compile.
>
> SEO-AI was built around both. Strategy reports per client per month are a one-click export. Outreach throughput per analyst typically 3-5×. Margin on the link-building service line tends to recover within ~2 months.
>
> Want me to send the 60-sec demo video instead of a meeting? Lower commitment, you can decide if a call is worth it.
>
> {{your_name}}

---

## Email 4 — Day 12 (the breakup)

**Subject (reply to email 3):** _re: is link-building still the agency bottleneck?_

**Body:**

> {{first_name}} — closing the loop.
>
> If now's not the right time, no worries. I'll stop reaching out.
>
> If it ever changes — even a year from now — reply with "ping me Q3" or whatever, and I'll come back then.
>
> Thanks for the time,
> {{your_name}}

**Why this works:** the breakup email has the highest reply rate of the sequence (it relieves the sender's pressure and converts the lukewarm). Don't skip it.

---

## Tactical notes

- **Send window:** Tue–Thu, 7:30–9:30am their local timezone.
- **Volume cap:** 30 emails/day per sender mailbox. Higher tanks deliverability.
- **Domain:** send from a separate `outreach.{{your_domain}}` subdomain, not your main MX.
- **Warm-up:** new domains go through a 4-week warm-up before this sequence runs.
- **Stop conditions:** any reply, including auto-replies that mention "out of office until..." (just resume after that date).
- **Tracking:** opens and clicks tracked, but **don't make tracking pixels visible** — many B2B inboxes flag those.

---

## Targeting filters (Apollo / SalesNav)

- Title: `head of seo`, `seo lead`, `director of seo`, `link building manager`, `agency owner` (if <20 employees), `co-founder` (agency)
- Industry: `Marketing & Advertising`, `Digital Marketing`, `SEO Services`
- Headcount: 5-50
- Geography: US/UK/CA/AU first (English-language outreach proven)
- Tech filter: any with HubSpot, Pipedrive, or Salesforce on their stack (signals process maturity)

Exclusion: agencies that primarily do paid media (no link-building service line).

---

## Reply-handling playbook

| Reply type | Response |
|------------|----------|
| "Not interested" | Thank, opt out, move on. No save attempt. |
| "Send me more info" | Send 60-sec demo video + 1-paragraph "what it does" + booking link. Don't push. |
| "What does it cost?" | Don't quote pricing in email. "Depends on volume — easiest in 10 min on a call. Here's my calendar: {{link}}." |
| "We already use Pitchbox / Postaga / etc." | "Cool — most teams keep their existing tool. SEO-AI generates the inputs (opportunities + drafts) you'd put into Pitchbox. 10 min and I'll show how they fit." |
| "Not the right person" | "Thanks — who would be? Happy to forward this thread." |
| Auto-reply (OOO) | Pause, resume after their return date. |
