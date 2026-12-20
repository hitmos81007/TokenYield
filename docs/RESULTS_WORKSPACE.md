# Results workspace

## Before and after

The public deployment at revision `25304ba` was inspected in Chrome at 390px using the bundled three-workload example. The private report was 11,742px high. The scenario lab started at 3,278px, all three workload disclosures were open, and the implementation playbook started at 9,525px. The live model explorer, an existing public report and health endpoint returned HTTP 200.

| View | What to do |
| --- | --- |
| Overview | Read the current and optimized spend, monthly and annual savings, estimated reduction, before-and-after bars and highest positive marginal action. Share or view the Meterline offer after reviewing the estimate. |
| Workloads | Open individual workload details to inspect the billing segments, alternative models, quality evidence and provider rates. Example and user-entered workloads have distinct labels. |
| Scenario lab | Compare proposed assumptions with the originals. Accepted spend remains fixed. Switch comparison bars between a shared scale and a scale for each workload. Advanced levers are collapsed initially. |
| Model validation | Evaluate the named endpoints with representative prompts. An identical pair needs no substitution comparison. For an unavailable pair, paste two independently generated answers and record a qualitative assessment. Manual answers are in memory for this report only. |
| Action plan | Review selected changes, their marginal savings, effort and risk judgments, prerequisites and appropriate validation steps. |
| Evidence and methodology | Review baseline rules, pricing caveats and calculation methodology. |

The report tabs preserve scenario settings, expanded items and manual answer text while switching views. Arrow keys move between tabs. Home and End jump to the first and last tab. The selected tab advances into its panel with Tab. Printing uses the active scenario and includes the full workload list from any view.

The inactive tab label on white has a 7.73:1 contrast ratio. The selected label on its light emerald background has a 7.29:1 ratio. The emerald keyboard outline against white has a 5.48:1 ratio, and keyboard focus was observed during browser verification.

## Intake and draft handling

Existing manual, AI and CSV inputs use the same draft. Confirm AI and CSV additions or replacements after reviewing the extracted values. Loading examples offers explicit append and replace options for a nonempty draft.

Voice dictation requires a secure browser context that exposes the [SpeechRecognition API](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) or its prefixed equivalent. The user starts it, can stop or cancel it, reviews and edits the transcript, then chooses whether to add it to the typed description. A separate **Extract workloads** action submits text under the existing 4,000-character limit. TokenYield has no audio upload, and the provider and database spending controls are reused. The browser may use a remote speech service. Typing remains available when dictation fails or is unsupported.
