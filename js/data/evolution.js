/* ----------------------------------------------------------------------------
   mmurr.ai — model history (evolution.html). Hand-kept; js/data/eci.js is the
   part a robot refreshes, joined here by exact model name.

   models: [name as Epoch writes it, lab, release date, $ in, $ out per 1M tokens
            at launch, how firm, note]
     's' = launch price agrees with the LiteLLM registry or the vendor's own page,
           read 21 December 2026
     'v' = retired model, launch price from the public record at the time, not
           re-checked against a live page
   A null price means it is not on general sale: it counts for capability only.
   TO ADD A MODEL: one line here, plus its step in js/factors.js if it replaces
   one the calculator uses. tools/check-fresh.mjs opens an issue when Epoch's
   index holds a new top model that is missing from this list.
---------------------------------------------------------------------------- */
window.MMURR_EVO = {
  checked: '2026-12-21',
  models: [
    ['GPT-4 (Mar 2023)','OpenAI','2023-03-14',30,60,'s'],
    ['GPT-3.5 Turbo (Jun 2023)','OpenAI','2023-06-13',1.5,2,'v'],
    ['GPT-4 Turbo (Nov 2023)','OpenAI','2023-11-06',10,30,'s'],
    ['Claude 3 Opus','Anthropic','2024-02-29',15,75,'v'],
    ['Claude 3 Haiku','Anthropic','2024-03-07',0.25,1.25,'v'],
    ['GPT-4o (May 2024)','OpenAI','2024-05-13',5,15,'s'],
    ['Claude 3.5 Sonnet','Anthropic','2024-06-20',3,15,'v'],
    ['GPT-4o mini','OpenAI','2024-07-18',0.15,0.60,'s'],
    ['Gemini 1.5 Flash (Sep 2024)','Google','2024-09-24',0.075,0.30,'v'],
    ['Gemini 1.5 Pro (Sept 2024)','Google','2024-09-24',1.25,5,'v'],
    ['o1','OpenAI','2024-12-05',15,60,'s','The first model sold on "thinking" before it answers'],
    ['Gemini 2.0 Flash (Feb 2025)','Google','2025-02-05',0.10,0.40,'v'],
    ['Claude 3.7 Sonnet','Anthropic','2025-02-24',3,15,'v'],
    ['Gemini 2.5 Pro (Mar 2025)','Google','2025-03-31',1.25,10,'s'],
    ['GPT-4.1','OpenAI','2025-04-14',2,8,'s'],
    ['o3','OpenAI','2025-04-16',10,40,'v'],
    ['Claude Opus 4','Anthropic','2025-05-22',15,75,'s'],
    ['Claude Sonnet 4','Anthropic','2025-05-22',3,15,'s'],
    ['Gemini 2.5 Flash (Jun 2025)','Google','2025-06-17',0.30,2.50,'s'],
    ['Claude Opus 4.1','Anthropic','2025-08-05',15,75,'s'],
    ['GPT-5','OpenAI','2025-08-07',1.25,10,'s'],
    ['GPT-5 mini','OpenAI','2025-08-07',0.25,2,'s'],
    ['GPT-5 nano','OpenAI','2025-08-07',0.05,0.40,'s'],
    ['Claude Sonnet 4.5','Anthropic','2025-09-29',3,15,'s'],
    ['Claude Haiku 4.5','Anthropic','2025-10-15',1,5,'s'],
    ['GPT-5.1','OpenAI','2025-11-13',1.25,10,'s'],
    ['Gemini 3 Pro','Google','2025-11-18',2,12,'v'],
    ['Claude Opus 4.5','Anthropic','2025-11-24',5,25,'s','Opus price cut by two thirds'],
    ['GPT-5.2','OpenAI','2025-12-11',1.75,14,'s'],
    ['Gemini 3 Flash','Google','2025-12-17',0.50,3,'s'],
    ['Claude Opus 4.6','Anthropic','2026-02-05',5,25,'s'],
    ['Claude Sonnet 4.6','Anthropic','2026-02-17',3,15,'s'],
    ['Gemini 3.1 Pro','Google','2026-02-19',2,12,'s'],
    ['GPT-5.4','OpenAI','2026-03-05',2.50,15,'s'],
    ['Claude Opus 4.7','Anthropic','2026-04-16',5,25,'s'],
    ['GPT-5.5','OpenAI','2026-04-23',5,30,'s','Twice the price of GPT-5.4'],
    ['Gemini 3.5 Flash','Google','2026-05-19',1.50,9,'s'],
    ['Claude Opus 4.8','Anthropic','2026-05-28',5,25,'s'],
    ['Claude Fable 5','Anthropic','2026-06-09',10,50,'s','Access paused 12 June to 1 July under US export controls'],
    ['Claude Sonnet 5','Anthropic','2026-06-30',2,10,'s'],
    ['GPT-5.6 Sol','OpenAI','2026-07-09',5,30,'s'],
    ['Claude Opus 5','Anthropic','2026-07-24',5,25,'s'],
    ['Claude Fable 5.1','Anthropic','2026-09-01',10,50,'s'],
    ['Gemini 3.8 Flash','Google','2026-09-02',0.75,3.75,'s','Introductory price, doubling on 1 January 2027'],
    ['GPT-6 Astra','OpenAI','2026-09-03',10,50,'s'],
    ['Grok 4.7','Other','2026-09-21',2,6,'s','xAI'],
    ['Claude Opus 5.5','Anthropic','2026-09-22',4,20,'s'],
    ['GPT-6 Sol','OpenAI','2026-09-22',2,10,'s'],
    ['GPT-6 Luna','OpenAI','2026-09-22',0.10,0.50,'s'],
    ['Claude Sonnet 5.5','Anthropic','2026-09-28',2,10,'s'],
    ['GPT-6.1 Sol','OpenAI','2026-09-29',2,10,'s'],
    ['Claude Haiku 5.5','Anthropic','2026-10-07',0.10,0.50,'s','For prompts up to 100,000 tokens'],
    ['Gemini 4 Argon','Google','2026-10-13',2,10,'s','Introductory price. Retired 15 December 2026'],
    ['GPT-6.1 Terra','OpenAI','2026-10-26',1,5,'s'],
    ['Mistral Large 4','Other','2026-11-05',0.70,2.10,'s','Mistral. Open weights'],
    ['Claude Fable 5.2','Anthropic','2026-11-09',8,40,'s'],
    ['Gemini 4 Carbon','Google','2026-11-10',2,10,'s','Introductory price. $4/$20 since 1 December 2026'],
    ['Gemini 4 Hydrogen','Google','2026-11-12',1.50,7.50,'s'],
    ['GPT-6.2 Astra','OpenAI','2026-11-17',8,40,'s'],
    ['GPT-6.2 Sol','OpenAI','2026-11-17',2,10,'s'],
    ['Gemini 4 Neon','Google','2026-11-18',3,15,'s'],
    ['GPT-6.3 Astra','OpenAI','2026-12-11',8,40,'s'],
    ['Claude Opus 5.6','Anthropic','2026-12-21',4,20,'s'],
    ['Claude Sonnet 5.6','Anthropic','2026-12-21',2,10,'s'],
    ['GPT-Ada','OpenAI','2026-12-21',null,null,'s','Selected companies only. No public price'],
  ],

  // When each stopped being sold on the maker's own API. From the deprecation pages of
  // OpenAI, Anthropic and Google, read 21 December 2026. Not listed = still on sale then.
  off: {
    'GPT-3.5 Turbo (Jun 2023)':'2024-09-13', 'GPT-4 (Mar 2023)':'2026-10-23', 'GPT-4 Turbo (Nov 2023)':'2026-10-23',
    'GPT-4o (May 2024)':'2026-10-23', 'o1':'2026-10-23', 'o3':'2026-12-11', 'GPT-5':'2026-12-11', 'GPT-5 mini':'2026-12-11', 'GPT-5 nano':'2026-12-11',
    'GPT-4o mini':'2027-01-14', 'GPT-4.1':'2027-01-14', 'GPT-5.1':'2027-04-01',
    'Claude 3 Opus':'2026-01-05', 'Claude 3 Haiku':'2026-04-20', 'Claude 3.5 Sonnet':'2025-10-28', 'Claude 3.7 Sonnet':'2026-02-19',
    'Claude Opus 4':'2026-06-15', 'Claude Sonnet 4':'2026-06-15', 'Claude Opus 4.1':'2026-08-05', 'Claude Sonnet 4.5':'2026-11-30',
    'Gemini 1.5 Flash (Sep 2024)':'2025-09-24', 'Gemini 1.5 Pro (Sept 2024)':'2025-09-24', 'Gemini 2.0 Flash (Feb 2025)':'2026-06-01',
    'Gemini 2.5 Pro (Mar 2025)':'2026-10-16', 'Gemini 3 Pro':'2026-03-09', 'Gemini 4 Argon':'2026-12-15',
  },

  // METR, "Q4 2026 capability update", 20 November 2026, Figure 10 data file:
  // task length (minutes of skilled human time) an agent finishes half the time,
  // on the pooled TH1.1 + TH2 suite, with 95% intervals. One suite throughout, so
  // the points are comparable; METR's older published figures are not mixed in.
  metr: {
    published: '2026-11-20', url:'https://metr.org/blog/2026-11-20-q4-2026-capability-update/',
    doublingMonths: 3.61, doublingCI: [2.08, 4.94],
    rows: [   // [name, lab, release, minutes, low, high]
      ['GPT-4o','OpenAI','2024-05-13',7.11,3.82,13.53],
      ['o1','OpenAI','2024-12-05',35.25,15.66,66.07],
      ['GPT-5','OpenAI','2025-08-07',180.56,97.88,334.46],
      ['Claude Opus 4.5','Anthropic','2025-11-24',275.37,144.68,510.98],
      ['Claude Opus 4.6','Anthropic','2026-02-05',384.05,193.38,729.59],
      ['GPT-5.4','OpenAI','2026-03-05',356.67,199.46,592.05],
      ['Claude Opus 4.7','Anthropic','2026-04-16',502.97,257.94,937.61],
      ['GPT-5.5','OpenAI','2026-04-23',664.34,365.90,1116.40],
      ['Claude Opus 4.8','Anthropic','2026-05-28',710.61,366.91,1268.14],
      ['Claude Fable 5','Anthropic','2026-06-09',934.74,534.84,1939.30],
      ['GPT-5.6 Sol','OpenAI','2026-07-09',716.59,393.39,1239.23],
      ['Claude Opus 5','Anthropic','2026-07-24',1194.81,566.79,5174.83],
      ['Claude Fable 5.1','Anthropic','2026-09-01',1812.89,718.74,18464.10],
      ['GPT-6 Astra','OpenAI','2026-09-03',2416.33,791.51,158701.00],
      ['Claude Opus 5.5','Anthropic','2026-09-22',2337.38,714.87,75176.60],
    ],
  },

  // Energy for one everyday text prompt, Wh: only figures someone published.
  // They were measured in different ways, so read them as separate reports, not
  // a trend line. Published by OpenAI on 9 December 2026.
  energy: [   // [date, Wh, who, what, how firm, url]
    ['2023-10-10',3.0,'Independent estimate','ChatGPT, from assumed hardware and traffic (de Vries, Joule)','v','https://doi.org/10.1016/j.joule.2023.09.004'],
    ['2025-02-07',0.3,'Epoch AI','GPT-4o, estimated from first principles','v','https://epoch.ai/gradient-updates/how-much-energy-does-chatgpt-use'],
    ['2025-06-10',0.34,'OpenAI','"Average" ChatGPT query. No method given','v','https://blog.samaltman.com/the-gentle-singularity'],
    ['2025-08-21',0.24,'Google','Median Gemini Apps prompt, measured in production','s','https://cloud.google.com/blog/products/infrastructure/measuring-the-environmental-impact-of-ai-inference'],
    ['2026-06-15',0.31,'Microsoft','Typical query to a large model, modelled','v','https://www.microsoft.com/en-us/microsoft-cloud/blog/2026/06/15/scaling-ai-with-8-to-20x-energy-efficiency/'],
    ['2026-07-15',0.33,'OpenAI, typical','Median ChatGPT or Codex request, measured in July 2026','s','https://cdn.openai.com/pdf/inference-energy-and-water-use.pdf'],
    ['2026-07-15',2.9,'OpenAI, average','Mean of the same requests: long coding and agent jobs pull it up','s','https://cdn.openai.com/pdf/inference-energy-and-water-use.pdf'],
  ],
};
