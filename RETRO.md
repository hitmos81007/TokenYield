# TokenYield retrospective

## 1. The hardest bug I hit

The intake failure was the most serious bug because it affected the required AI feature. A description of three projects returned the same vague incomplete-response message as a much shorter chatbot description. One possibility was that Gemini hit its 2,048-token output limit. Others were malformed JSON, an unexpected finish reason, or the browser rejecting a successful response. The message alone couldn't tell me which layer to look at.

I used the two inputs for a protected reproduction and inspected the HTTP status. Both returned `502 invalid_output`. The adapter had already accepted the provider envelope, the `STOP` finish reason and the candidate JSON. The server rejected the extraction before the browser got a successful response. A follow-up identified cross-field validation failures involving quality provenance and the model ID in the three-workload case. I kept the diagnostics to predefined field paths and error codes so the investigation didn't require logging anyone's description or the model's answer.

The fix spelled out those mappings in the prompt and kept strict validation and manual entry. I treated output size as a separate problem and checked synthetic one-, three- and five-workload responses before increasing the limit and updating the spending reservation. Both original inputs passed on protected Preview, and the fix was merged after CI passed. [Intake incident verification](TESTS.md#intake-incident--2026-12-18) · [PR #1](https://github.com/hitmos81007/TokenYield/pull/1)

## 2. A decision I reversed

I started with a single estimate for each workload based on a pinned pricing catalog. The point of pinning the catalog was to make it possible to explain where a number came from and reproduce it later. That was straightforward until the OpenAI source check turned up two official long-context output prices for the same endpoints. For Astra the documented values were $80 and $60 per million output tokens. For Sol they were $20 and $15. Choosing one page and displaying a single answer would have hidden a disagreement that could change the result.

I kept the versioned catalog and changed how the estimate is presented. TokenYield uses the higher documented tariffs for the main estimate where the conflict applies, but runs both rates through the engine and shows the resulting range. A higher baseline can also make a replacement look more attractive, so the uncertainty matters to savings as well as the original cost. Published reports retain the original snapshot and figures.

The additional calculation made the results page slightly harder to explain. It was worth it because an engineer checking a proposed switch can see the effect of the disputed tariff and decide whether to confirm it before acting. [Pricing sources](PRICING_SOURCES.md) · [Decision record](docs/DECISIONS.md#m4c-pricing-and-optional-operations)

## 3. How the intake prompt evolved

This was one of the descriptions that failed before the intake fix:

> I use GPT-6.2 Sol from OpenAI for a chatbot. I expect 2,000 monthly requests, averaging 2,200 input tokens and 350 output tokens. The task is chat, good-enough quality, with 50% repeated input and 0% batch eligibility. Assume standard pricing with no existing discounts.

The provider had already rejected an earlier, more heavily constrained response schema with HTTP 400. I pared the provider-facing grammar down to required fields, primitive types and a constrained outcome, while keeping stricter Zod checks on the server. The later incident showed the remaining problem with that split. A response could be valid JSON and still fail because the values didn't follow the domain rules. That is why asking for JSON alone wasn't enough.

I updated the instructions with examples of how to mark explicitly stated quality, how to select the exact catalog model ID and how to leave uncertain fields unknown. I also asked for compact JSON. The review screen kept the distinction between inferred and user-provided values so someone could notice and correct an assumption before getting a report. After the change, the short chatbot input produced one reviewable workload and the longer project description produced three. The local checks also cover responses with five workloads and invalid outputs. [Prompt and schema](PROMPTS.md) · [Verification](TESTS.md#intake-incident--2026-12-18)

## 4. How I used AI coding tools

Codex was the only AI coding tool I used. It helped scaffold the Next.js app, implement the workload and pricing modules, write tests and investigate integration failures. I used it for code review and documentation as well. The separate prompts in `PROMPTS.md` are for the Gemini workload extractor inside the app. Gemini structures input for review. TypeScript code with decimal arithmetic calculates cost and savings from the catalog.

I relied on the official provider sources for tariffs and the automated tests for arithmetic. During comparison testing, Codex's instructions expected the report to recommend Gemini 3.1 Flash-Lite. The report I was looking at still showed Gemini 3.5 Flash-Lite as both the current and recommended endpoint, with zero estimated savings. I pointed that out and shared the screenshots. The later reproduction showed that the switch depended on classification, the economy quality requirement and confirmed routine traffic. I could check whether the report met those conditions before sending a live prompt. I took the same approach to voice testing. A $15.80 result from a typed workload established that extraction and calculation worked. I confirmed the physical microphone handoff in a separate run. [Comparison and voice verification](TESTS.md#m7-catalog-candidate)

## 5. My self-ratings

My overall score is **8/10**. The same score has different reasons in each area.

- **Discipline — 8/10.** I used milestones and protected Preview checks to keep releases manageable, though my Git history ended up concentrated on four dates.
- **Code quality — 8/10.** The cost engine stays separate from the UI and the AI provider, with tests for the overlap between discounts and ways a provider response can fail.
- **Design sense — 8/10.** The private results workspace puts the spend and savings up front and keeps the evidence available when I want to see how a number was calculated.
- **Problem-solving — 8/10.** Reproducing the intake failure with the original inputs helped narrow it to schema validation and gave me a way to verify the fix.
- **Product thinking — 8/10.** I kept the report useful without asking for an email first, and the three interviews showed where developers needed more than a model price comparison.

The main places I would improve are spreading the work more evenly, keeping the daily notes as I go, and reserving time to retest mobile performance after the last release. Those are parts of shipping the project too.
