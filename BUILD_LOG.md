# Build log

My hours are based on my own record. I reconstructed the technical notes and next steps from Git, verification records and my interview notes. All dates are in IST.

## Day 1 — 2026-12-15

**Hours worked:** 3

**Shipped today:** Set up TokenYield, added a persistent multi-workload builder and built the deterministic optimizer from sourced pricing. Added guarded AI intake, a scenario view, public report sharing and dynamic social previews. [Git history](https://github.com/hitmos81007/TokenYield/commits/b6de37a)

**Learned:** A scenario is only useful if it keeps the current bill fixed. Otherwise a change to the proposed settings can move the baseline and make the savings misleading.

**Stuck on:** Hosted Gemini, report persistence and email still needed live verification at the deployment gate. [Verification](TESTS.md#m3-verification--2026-12-15)

**Tomorrow:** Verify the intake, report link and email with the hosted services.

## Day 2 — 2026-12-16

**Hours worked:** 6

**Shipped today:** Verified report email through Brevo, added CSV import, the model explorer and private print, then deployed the widget and alert enrollment. Published a cost range for disputed long-context pricing. [Git history](https://github.com/hitmos81007/TokenYield/commits/2fd297b)

**Learned:** Two official pricing pages can disagree. Showing the range made it easier to explain how the choice of tariff affects the estimate and the savings.

**Stuck on:** The shared daily budget could not cover the live comparison reservation. The release kept manual comparison available. [Live comparison preflight](TESTS.md#m4d-verification--2026-12-16)

**Tomorrow:** I have online classes. The next open technical check is the live comparison when the shared budget permits it.

## Day 3 — 2026-12-17

**Hours worked:** 0

**Shipped today:** Nothing. I had online college classes.

**Learned:** —

**Stuck on:** —

**Tomorrow:** Continue verification when I’m back on the project.

## Day 4 — 2026-12-18

**Hours worked:** 8

**Shipped today:** Reproduced the incomplete AI intake error in protected Preview. Added privacy-safe diagnostics, clarified the prompt and added regression coverage for schema failures and manual fallback. The fix was still on the intake branch. [Prompt fix](https://github.com/hitmos81007/TokenYield/commit/b038a41) · [Verification](TESTS.md#intake-incident--2026-12-18)

**Learned:** The same error message can cover several failures. The HTTP status and a bounded validation label gave me more to go on than the length of the description.

**Stuck on:** The original messages failed server-side schema validation. The first verification attempt for the fix also hit the application’s hourly rate limit before it could reach Gemini.

**Tomorrow:** Rerun both workload descriptions after the normal rate-limit reset, before merging the fix.

## Day 5 — 2026-12-19

**Hours worked:** 0

**Shipped today:** No build work. I had online college classes. Separately, I spoke with Mrityunjay for 11 minutes and Ashwin for 13 minutes about their own workloads. [Interview notes](CUSTOMER_CONVERSATIONS.md)

**Learned:** Both interviews went beyond the LLM bill. Mrityunjay brought up third-party APIs and Ashwin brought up hosting and infrastructure.

**Stuck on:** —

**Tomorrow:** Finish the protected intake checks and follow up with Guru.

## Day 6 — 2026-12-20

**Hours worked:** About 3

**Shipped today:** Verified and deployed the intake fix, clarified application and provider quota errors, and released the results workspace and guarded voice intake. Added verified Gemini and Groq prices. Spoke with Guru for 14 minutes and committed the three interview summaries and transcripts. [Git history](https://github.com/hitmos81007/TokenYield/commits/082b3f0)

**Learned:** A correct report confirmed that extraction and calculation worked for that input. To verify voice intake I also had to confirm that the same run started with an uploaded microphone recording.

**Stuck on:** The dedicated Gemini project’s remaining quota could not be confirmed for both exact comparison endpoints. Live comparison stayed disabled and manual comparison remained available. [Final comparison gate](TESTS.md#final-exact-pair-verification-gate)

**Tomorrow:** Finish the submission files and demo, and recheck the live URL and CI before submitting.
