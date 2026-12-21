/* ----------------------------------------------------------------------------
   mmurr.ai — Snowflake prices (snowflake.html, and the credit rate in factors.js)

   Source: Snowflake Service Consumption Table, effective 18 December 2026, read
   21 December 2026. https://snowflake.com/legal/creditconsumptiontable
     Table 2(a) Platform Credit, On Demand, USD    → platform
     Table 2(b) AI Credit, On Demand, USD          → aiCredit
     Table 1(a) standard warehouses, credits/hour  → warehouse
     Table 6(e) Snowflake CoCo                     → models[].coco
     Table 6(d) CoWork, Cortex Agents, Analyst     → models[].cowork
   Rates are AI Credits per 1M tokens: [input, output, cache write, cache read].
   Cache write = the 5-minute column for Claude, the general column for OpenAI;
   null where the table lists none (charged here at the input rate).

   Left out on purpose: Gemini 3.7 and 3.8 Flash are on a promotional rate that
   the table says doubles on 1 January 2027 "or another date Snowflake sets".
   TO REFRESH: re-read the table, change the numbers, change asOf and checked.
---------------------------------------------------------------------------- */
window.MMURR_SNOW = {
  asOf: '2026-12-18', checked: '2026-12-21',
  source: 'https://snowflake.com/legal/creditconsumptiontable',
  aiCredit: { regional: 2.20, global: 2.00 },
  platform: {   // AWS London / Azure UK South · AWS N. Virginia · AWS Frankfurt
    UK: { standard:2.70, enterprise:4.00, critical:5.40, place:'London' },
    US: { standard:2.00, enterprise:3.00, critical:4.00, place:'N. Virginia' },
    EU: { standard:2.60, enterprise:3.90, critical:5.20, place:'Frankfurt' },
  },
  warehouse: { XS:1, S:2, M:4 },
  models: [
    { id:'claude-haiku-5-5',      name:'Claude Haiku 5.5',  coco:[0.055,0.275,0.069,0.006], cowork:[0.065,0.325,0.082,0.007] },
    { id:'openai-gpt-6-luna',     name:'GPT-6 Luna',        coco:[0.055,0.275,0.069,0.006], cowork:[0.065,0.325,0.081,0.007] },
    { id:'openai-gpt-6.1-terra',  name:'GPT-6.1 Terra',     coco:[0.55,2.75,0.688,0.028],   cowork:[0.65,3.25,0.813,0.033] },
    { id:'openai-gpt-6.2-sol',    name:'GPT-6.2 Sol',       coco:[1.10,5.50,1.375,0.055],   cowork:[1.30,6.50,1.625,0.065] },
    { id:'claude-sonnet-5-5',     name:'Claude Sonnet 5.5', coco:[1.10,5.50,1.375,0.055],   cowork:[1.30,6.50,1.625,0.065] },
    { id:'gemini-4-carbon',       name:'Gemini 4 Carbon',   coco:[2.20,11.00,null,0.11],    cowork:[2.60,13.00,null,0.13] },
    { id:'claude-opus-5-5',       name:'Claude Opus 5.5',   coco:[2.20,11.00,2.75,0.11],    cowork:[2.60,13.00,3.25,0.13] },
    { id:'claude-fable-5-2',      name:'Claude Fable 5.2',  coco:[4.40,22.00,5.50,0.11],    cowork:[5.20,26.00,6.50,0.13] },
    { id:'openai-gpt-6.3-astra',  name:'GPT-6.3 Astra',     coco:[4.40,22.00,5.50,0.22],    cowork:[5.20,26.00,6.50,0.26] },
  ],
  // ASSUMPTIONS. Snowflake publishes no typical token counts, so these describe
  // the work, and the page shows every one as an editable input.
  //   steps    model calls per question (plan, look up a table, run SQL, fix, answer)
  //   context  tokens sent on the first step: instructions, tools, table definitions
  //   result   tokens a step adds by returning rows or errors
  //   output   tokens the model writes per step
  //   mins     warehouse minutes the question keeps running
  kinds: {
    lookup:   { label:'Look something up', eg:'"What was the fund\'s net exposure on Friday?"',              steps:3,  context:15000, result:1000, output:300,  mins:1 },
    analysis: { label:'Work something out', eg:'"Why did gross exposure move this month, by sector?"',        steps:8,  context:25000, result:2000, output:600,  mins:2 },
    build:    { label:'Build something',    eg:'"Write and test a pipeline that loads this file every day."', steps:25, context:40000, result:3000, output:1200, mins:6 },
  },
};
