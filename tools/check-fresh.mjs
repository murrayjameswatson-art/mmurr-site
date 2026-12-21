/* ----------------------------------------------------------------------------
   mmurr.ai — what on this site is going stale? Run: node tools/check-fresh.mjs
   Prints a Markdown list and exits 0. The Action opens one issue from it.
     1. Hand-checked data older than its limit (MMURR_CHECKED, Snowflake rates).
     2. Announced price changes due within 14 days, and any that just landed.
     3. Models near the top of Epoch's index that the model history lacks.
---------------------------------------------------------------------------- */
import { readFileSync, appendFileSync } from 'node:fs';
import vm from 'node:vm';
const w = { location:{ hostname:'ci' } }; w.window = w;
w.document = { addEventListener(){} }; w.console = console;
const ctx = vm.createContext(w);
for (const f of ['data/api-prices','data/fx-history','data/snowflake','data/eci','data/evolution','factors'])
  vm.runInContext(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8'), ctx);

const today = process.argv[2] || new Date().toISOString().slice(0, 10);
const days = d => Math.round((Date.parse(today) - Date.parse(d.length === 7 ? d + '-01' : d)) / 864e5);
const out = [];

const LIMIT = { models:21, evo:21, local:60, cost:120, grid:180, uk:120 };
const NAME = { models:'the model list (js/factors.js)', evo:'the model history (js/data/evolution.js)', local:'the open models (js/data/local-models.js)', cost:'the cost-of-service inputs (js/cost-model.js)', grid:'the data-centre site lists', uk:'the UK data-centre figures' };
for (const [k, d] of Object.entries(w.MMURR_CHECKED))
  if (days(d) > (LIMIT[k] ?? 90)) out.push(`Check ${NAME[k] ?? k}: last checked ${d}, ${days(d)} days ago.`);
if (days(w.MMURR_SNOW.checked) > 45) out.push(`Re-read the Snowflake consumption table: last checked ${w.MMURR_SNOW.checked}.`);
if (days(w.MMURR_EVO.metr.published) > 110) out.push(`METR usually publishes quarterly: look for a newer task-length update than ${w.MMURR_EVO.metr.published}.`);
if (days(w.MMURR_ECI.fetched) > 7) out.push(`The capability index has not refreshed since ${w.MMURR_ECI.fetched}: check the Action.`);

for (const [k, list] of Object.entries(w.MMURR_DATA.models.scheduled || {}))
  for (const [date, label] of list) if (Math.abs(days(date)) <= 14)
    out.push(`${k}: "${label}" ${days(date) < 0 ? 'takes' : 'took'} effect on ${date}. Confirm it against the vendor's page.`);

const known = new Set(w.MMURR_EVO.models.map(m => m[0]));
const top = Math.max(...w.MMURR_ECI.rows.map(r => r[2]));
for (const [name, date, score] of w.MMURR_ECI.rows)
  if (score >= top - 6 && days(date) <= 120 && !known.has(name) && !/ Pro$/.test(name))
    out.push(`Epoch's index has **${name}** (${date}, ${score}) and the model history doesn't. Add it to js/data/evolution.js with its launch price.`);

const scored = new Set(w.MMURR_ECI.rows.map(r => r[0]));
const lost = w.MMURR_EVO.models.filter(m => !scored.has(m[0]) && days(m[2]) > 45).map(m => m[0]);
if (lost.length) out.push(`No index score matches these names in js/data/evolution.js, so they are missing from the charts: ${lost.join(', ')}. Epoch may have renamed them.`);

console.log(out.length ? out.map(x => '- [ ] ' + x).join('\n') : 'Nothing is overdue.');
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `count=${out.length}\n`);
