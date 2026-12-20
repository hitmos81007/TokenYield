# Customer conversations

I asked three friends of mine who are actually paying for LLM APIs to have a go with Tokenyield on their own student projects. We looked at what they're spending at the moment, what it would cost them with a cheaper setup and whether they’d actually be interested in making the switch. We also asked what they’d add to the tool. Our original chat logs are in the appendix.

All times below are in IST.

## 1. Mrityunjay — HeatShield

**Interview.** 19 December 2026, 10:12–10:23 a.m. (11 minutes)

Mrityunjay is a student developer working on HeatShield. He's got hydration tracking in, and is just about to finish the weather monitoring and heat risk calculation bits when we spoke. The app works out the risk score via an algorithm. He's using GPT-6.2 Sol to do the weather explanation and to write the analytics summaries. [HeatShield live app](https://heat-shield-bdvv.vercel.app)

The app does about 100 weather explainings a day and 200 analytics reports a month which is approximately 3,200 requests in a 30 day month at an estimated cost of $17.40. I asked him to describe those requests in his own words and have a look at what TokenYield has pulled. He saw an estimate of $3.63 a month with Gemini 3.5 Flash-Lite. He felt the cheaper model would be sufficient for the basic weather explainings. We’d still need to check the quality of the explainings and the summaries.

That's convenient bro. Model prices el lam separately search panna theva illa.

For the basic weather stuff cheaper models will do aagalam.

> Everything on the ore platform is going to calculate panna better.

He enjoyed looking at how his bill would escalate as more people used the app. What struck me was how quickly he brought up the rest of his API costs. He wanted to budget for maps, weather, voice to text and translation all in one place. I've put that on the roadmap as a potential expansion.

## 2. Guru — Cyber Investigation Agent

**Interview.** 20 December 2026, 1:03–1:17 p.m. (14 minutes)

Guru is a student developer building a forensic investigation app. The aim is to make it easier to go through the evidence and build a timeline. He's currently using Ollama, Gemma 3, local embeddings and RAG for his local work. For cloud reasoning he's using GPT-6.2 Sol. [Cyber project repository](https://github.com/vgsguru/Cyber)

We were at $62.20/month for around 3,000 evidence analysis requests and 400 investigation reports. I asked Guru to enter the reasoning and reporting separately in TokenYield. In the scenario we ran he kept 75% of the evidence reasoning on his current model and used the cheaper model for the routine work and report summaries. That brought the estimate down to $42.70/month, roughly a 31% saving.

Final decision: human review.

> Investigation application la just cost reduce panrathukaga reasoning quality ah sacrifice panna mudiyathu.

> Model developer and API hosting provider are quite a different thing, ah yes, that's absolutely right.

What really stuck with me was that he was far more concerned about a missed clue than a lower bill. He wanted to see both models’ answers before he'd move any traffic at all. That gave me two things to look at in TokenYield with him. He wanted to be able to see which requests would move and which would not and to be able to compare the answers. He also wanted more model families and clearer labels as to who built the model and who hosts it.

## 3. Ashwin — Diabetes Risk Prediction

**Interview.** 19 December 2026, 9:54–10:07 p.m. (13 minutes)

Ashwin is a student developer working on a diabetes risk prediction app in Flask with the machine learning models doing the actual prediction. He's using GPT-6.2 Sol to explain the results, give some educational content and summarise the reports. I asked him to omit any actual patient data when he was playing with TokenYield. [Multi-Agent / Edufi project repository](https://github.com/Ashwinkumar07/Multi-Agent-/tree/main)

We were at $12.20 a month for around 2k explanations and 500 reports. TokenYield was at $2.58 a month with Gemini 3.5 Flash-Lite for the same two tasks. We stuck with the explanations and summaries in the comparison as the predictions would still be coming from his existing models. He said he’d want to check the accuracy of the cheaper model’s explanations before he'd consider switching.

But actual prediction ML model to handle pannum.

> Voice the workload explanation panna direct ah fields extract panra concept nice bro.

Actually bro LLM api expenditure = mattum project expense illa. Server, database, hosting, storage, compute ellame iruku.

I’d been asking Ashwin about the model costs and it came as a bit of a surprise when he started talking about hosting, databases, storage and compute. He wanted to know the full cost before he even deployed. I've put infrastructure costs on the roadmap as a separate follow-up. He also liked the idea of being able to use voice input to describe how the app works and go through the fields that get extracted without having to start from scratch.

## Combined results

| Workload | Requests per month | Approximate monthly baseline | Optimized monthly estimate | Estimated monthly savings |

| --- | ---: | ---: | ---: | ---: |

| HeatShield | 3,200 | $17.40 | $3.63 | $13.77 |

| Cyber | 3,400 | $62.20 | $42.70 | $19.50 |

| Multi-Agent / Edufi | 2,500 | $12.20 | $2.58 | $9.62 |

| **Total** | **9,100** | **$91.80** | **$48.91** | **$42.89** |

The monthly estimates shown represent a 46.7% reduction and an estimated $514.68 saving per annum. The source figure is $514.71. The underlying unrounded estimates were not provided.

## Appendix · Verbatim conversation record

```text
Customer Conversations — TokenYield
1. Mrityunjay — HeatShield
Project: HeatShield

Mohit: Bro antha heatshield project epdi poguthu?

Mrityunjay: Going good bro. Mostly completed weather monitoring and heat risk calculation part. Based on temperature, humidity, UV and user profile it calculates how vulnerable they are to heat. Hydration tracking also added.

Mohit: Weather data enga irunthu edukura?

Mrityunjay: Open-Meteo api use panrom bro. Heat vulnerability calculation algorithm based ah iruku.

Mohit: Any LLM api use panriya?

Mrityunjay: Yeah bro. Weather information explanations and analytics summary generation ku use panren. Main heat risk calculation algorithm based than.

Mohit: Which model?

Mrityunjay: GPT-6.2 Sol. Mainly response quality nala.

Mohit: Monthly usage approximately evlo iruku?

Mrityunjay: Around 100 weather explanation requests per day and monthly 200 analytics reports. Explanation ku around 1000 input tokens and 300 output tokens. Analytics konjam bigger irukum.

Mohit: So estimated monthly expenditure around $17.40 varuthu.

Mrityunjay: Yeah bro. Users increase aana expense um increase aagum la.

Mohit: Athuku than naa TokenYield build panniruken. Internship assignment ku. Try this once.

https://credex-swart.vercel.app/

Mrityunjay: Okay bro.

Mohit: Describe workload section la un project workload explain pannu.

Mrityunjay: So normal language la explain panna pothuma? Manually tokens ellame select panna vendama?

Mohit: Yeah. Extract pannitu once values verify pannu.

Mrityunjay: That's convenient bro. Model prices ellam separately search panna theva illa.

Mohit: Results la enna kaatuthu?

Mrityunjay: Gemini 3.5 Flash-Lite use panna monthly $3.63 varaikum reduce panlam nu kaatuthu. Almost 80% savings ah?

Mohit: Yeah approximately 79%. Quality suitable ah iruka nu mattum validate pannanum.

Mrityunjay: For basic weather explanations cheaper model work aagalam.

Mohit: Graphs and scenario lab epdi iruku?

Mrityunjay: Graphs useful ah iruku. User count increase aana cost epdi change aagum nu predict panra concept is good.

Mohit: Enna improve panna nalla irukum?

Mrityunjay: One thing bro. LLM api mattum illaama maps, weather, voice conversion and translation api pricing um include pannina useful ah irukum. Most applications use multiple third-party services la. Everything ore platform la calculate panna better.

Mohit: Overall as an internship assignment MVP?

Mrityunjay: As an MVP it's very good bro. Core functionality clear ah iruku. Internship submission ku strong project. Later other APIs include pannina actual developers kum useful ah irukum.
2. Guru — AI Investigation Agent
Project: Cyber — GitHub repository

Mohit: Guru bro antha investigation agent project epdi poguthu?

Guru: Mostly evidence processing and analysis side la working bro. Available information ah analyze panni important clues and investigation timeline generate panra concept.

Mohit: So multiple documents and other evidence ellame combine panni primary clue identify panna help pannuma?

Guru: Yeah. Manually ellame analyse panna time aagum la. Agent important information extract panni possible clues suggest pannum. Final decision human review than.

Mohit: Actual reasoning ku which LLM use panra?

Guru: Local side la Ollama and Gemma 3 use panrom. Local embeddings and RAG also iruku. Cloud-side reasoning ku GPT-6.2 Sol use panren.

Mohit: Every task kum same model use panriya?

Guru: Initially same model easy ah irukum. But report generation, extraction and complex reasoning ellathukum same model necessary illa probably.

Mohit: Monthly workload approximately evlo?

Guru: Around 3000 evidence analysis and reasoning requests. Most requests context heavy ah irukum. 6000 input tokens and around 500 output tokens. Monthly 400 investigation reports separate ah iruku.

Mohit: Current usage ku GPT-6.2 Sol la monthly approximately $62.20 varuthu.

Guru: Yeah bro. Scale increase aana more expensive aagum.

Mohit: Naa TokenYield nu oru platform build panniruken for optimizing exactly this kind of usage.

https://credex-swart.vercel.app/

Guru: How does that work?

Mohit: Basically model replacement, caching, batching and routing compare panni quality requirement maintain panna suitable strategies suggest pannum.

Guru: Okay that's important. Investigation application la just cost reduce panrathukaga reasoning quality ah sacrifice panna mudiyathu.

Mohit: Correct. Try adding reasoning and report generation as separate workloads.

Guru: Okay bro.

Mohit: 75% of evidence reasoning original model la retain pannitu remaining routine workload and report summaries cheaper model ku route panna enna expense kaatuthu?

Guru: Around $42.70 varuthu. Approximately 31% savings without replacing all critical reasoning requests.

Mohit: Model comparison feature useful ah irukuma?

Guru: Definitely. Recommendation mattum kudukratha vida output compare panna decision edukka easier ah irukum. Especially reasoning quality.

Mohit: What about scenario lab?

Guru: Multiple agents and requests increase panra scenario test panna useful bro. Annual expenses estimate pannalam.

Mohit: Overall what would u improve?

Guru: More LLM model families include pannu bro. Current providers apart from Kimi, Qwen, Llama, GLM and other open-weight models also. Each model different task la better ah irukum. Model developer and API hosting provider difference um clear ah iruntha good.

Mohit: Okay. As an MVP for internship assignment epdi iruku?

Guru: For internship MVP it's very good bro. Cost optimization plus quality consideration together irukrathu useful. More model coverage add panna future la commercial product ah develop pannalam.
3. Ashwin — Diabetes Risk Prediction
Project: Multi-Agent / Edufi — GitHub repository

Mohit: Ashwin bro diabetes risk prediction project la what are u using?

Ashwin: Python Flask bro. Machine learning models use panrom like Random Forest, Logistic Regression and Decision Tree. User inputs based on trained model prediction generate pannum.

Mohit: Completely ML based ah? Any LLM involvement iruka?

Ashwin: Actual prediction ML based than. LLM use panrathu prediction outcome ah understandable language la explain panrathuku and educational assistance ku.

Mohit: Report generation ku also LLM use panriya?

Ashwin: Yeah bro. Existing prediction output base panni summary generate panrom. But actual prediction ML model than handle pannum.

Mohit: Which LLM use panra?

Ashwin: GPT-6.2 Sol mainly because of explanation quality.

Mohit: Monthly around evlo requests iruku?

Ashwin: Around 2000 explanation requests and 500 reports bro. Explanation ku 800 input tokens and 250 output tokens. Reports ku 1500 input and 500 output tokens approximately.

Mohit: Okay current usage ku approximately $12.20 per month varuthu.

Ashwin: Yeah. For a student project manageable ah irunthalum users increase aana budget problem varalam.

Mohit: Naan internship assignment ku LLM cost optimizer platform build panniruken. Try this.

https://credex-swart.vercel.app/

Ashwin: Okay bro what should I enter?

Mohit: Just app uses enna model, monthly requests and token usage describe pannu. Voice input option um iruku. Real patient details enter pannatha.

Ashwin: Voice la workload explain panna direct ah fields extract panra concept nice bro.

Mohit: Yeah. Extracted data review pannitu optimization calculate pannalam.

Ashwin: Good. Especially unfamiliar users ku manually all parameters fill panrathu difficult ah irukum.

Mohit: Results la recommended model and cost enna kaatuthu?

Ashwin: Gemini 3.5 Flash-Lite use panna $2.58 per month varaikum reduce panna mudiyum nu kaatuthu.

Mohit: Almost 79% reduction. Explanation and summarization part ku mattum. Original prediction model change panna vendam.

Ashwin: Yeah bro. Output accuracy verify pannanum.

Mohit: Results la graphs, savings breakdown and quality requirements clear ah iruka?

Ashwin: Graph representation nala current expense and suggested expense compare panna easy. Quality requirement separate ah mention panrathu good.

Mohit: Anything more add panna useful ah irukum?

Ashwin: Actually bro LLM api expenditure mattum project expense illa. Server, database, hosting, storage, compute ellame iruku.

Mohit: So like complete cloud cost estimation?

Ashwin: Exactly. AWS, Azure, Google Cloud and database hosting ellame compare panni complete project monthly expense estimate panna useful ah irukum. Student developers ku before deployment itself budget planning pannalam.

Mohit: Overall as an internship assignment MVP?

Ashwin: Very good for an MVP bro. Concept, interface and optimization features strong ah iruku. Internship ku submit panra level la good idea. Complete infrastructure costing add panna even bigger product ah develop pannalam.
```
