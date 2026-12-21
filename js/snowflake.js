/* ----------------------------------------------------------------------------
   mmurr.ai — Snowflake AI Cost (snowflake.html)

   One question to an AI agent is several model calls, and each call re-sends
   everything so far. With S steps, C context tokens at the start and A tokens
   added per step (result + output), the whole conversation costs:
     first read (cache write)  C + (S−1)·A
     re-reading (cache read)   (S−1)·C + A·(S−1)(S−2)/2     ← grows with S²
     writing                   S·output
   Snowflake's docs do not say when caching applies, so the page gives a range:
   the headline assumes it always does; the ceiling assumes it never does, and
   charges first read + re-reading at the input rate.
---------------------------------------------------------------------------- */
(function(){
  const D = window.MMURR_SNOW, $ = id => document.getElementById(id);
  const DAYS = MMURR_DATA.basket.workdaysPerMonth;
  const S = { users:40, q:8, kind:'analysis', surface:'coco', model:'claude-sonnet-5-5', route:'regional', edition:'enterprise', wh:'XS',
              steps:0, context:0, result:0, output:0, mins:0, measured:0 };
  const STEPF = ['steps','context','result','output','mins'];
  const applyKind = () => STEPF.forEach(f => S[f] = D.kinds[S.kind][f]);
  applyKind();

  // tokens in one question
  function tokens(s){
    const n = Math.max(1, Math.round(s.steps)), add = s.result + s.output;
    return { first: s.context + (n-1)*add, again: (n-1)*s.context + add*(n-1)*(n-2)/2, out: n*s.output };
  }
  // AI Credits in one question, split by cause
  function credits(s, model){
    const [i, o, w, r] = model[s.surface], t = tokens(s);
    const first = t.first*(w ?? i)/1e6, again = t.again*r/1e6, out = t.out*o/1e6;
    return { first, again, out, total:first+again+out, uncached:(t.first+t.again)*i/1e6 + out, t };
  }
  // money, in the region's currency, for one question
  function price(s, model, region){
    const fx = fxAt(region, '9999-12'), ai = D.aiCredit[s.route]*fx, c = credits(s, model);
    const wh = s.mins/60*D.warehouse[s.wh]*D.platform[region][s.edition]*fx;
    if(s.measured > 0) return { measured:true, first:0, again:0, out:0, ai:s.measured*ai, high:s.measured*ai, wh, credits:s.measured, t:c.t };
    return { first:c.first*ai, again:c.again*ai, out:c.out*ai, ai:c.total*ai, high:c.uncached*ai, wh, credits:c.total, t:c.t };
  }

  const cur = () => D.models.find(m => m.id === S.model);
  let sym = '£';
  const big = v => sym + (v >= 100 ? Math.round(v).toLocaleString('en-GB') : v.toFixed(2));
  const small = v => v < 1 && sym !== '€' ? (v*100 >= 10 ? Math.round(v*100) : +(v*100).toPrecision(2)) + (sym === '£' ? 'p' : '¢') : sym + v.toFixed(2);
  const pct = (a, b) => b > 0 ? Math.round(a/b*100) + '%' : '0%';
  const PARTS = [['first','Reading the context the first time','#2F78B0'], ['again','Re-reading it at every step','#C99700'], ['out','Writing','#7B4E9E'], ['wh','Warehouse running the queries','#1B7F5C']];

  function draw(){
    const region = MMURR_REGION.get(); sym = MMURR_REGION.data().sym;
    const m = cur(), p = price(S, m, region), vol = S.users*S.q*DAYS;
    const each = p.ai + p.wh, month = each*vol, high = (p.high + p.wh)*vol;

    $('sf-total').textContent = big(month);
    $('sf-range').innerHTML = p.measured
      ? `Uses your own ${S.measured} AI Credits a question.`
      : `If prompt caching never applied it would be <b>${big(high)}</b>. Expect to land between the two.`;
    $('sf-facts').innerHTML = [
      [small(each), 'a question'],
      [big(each*S.q*DAYS), 'a person, a month'],
      [big(month*12), 'a year'],
      [vol.toLocaleString('en-GB'), 'questions a month'],
    ].map(([v, l]) => `<div class="stat"><div class="big">${v}</div><div class="lab">${l}</div></div>`).join('');

    // --- where one question's money goes
    const parts = PARTS.map(([k, l, c]) => [k === 'wh' ? p.wh : p[k], l, c]);
    if(p.measured) parts.splice(0, 3, [p.ai, 'AI Credits you measured', '#2F78B0']);
    $('sf-bar').innerHTML = parts.map(([v, l, c]) => `<span style="flex:${Math.max(v/each, 0)} 0 0;background:${c}" title="${l}: ${small(v)}"></span>`).join('');
    $('sf-bar').setAttribute('aria-label', 'One question: ' + parts.map(([v, l]) => `${l} ${small(v)}`).join(', '));
    $('sf-parts').innerHTML = parts.map(([v, l, c]) => `<tr><td><i style="background:${c}"></i>${l}</td><td class="v">${small(v)}</td><td class="v">${pct(v, each)}</td></tr>`).join('');
    const t = p.t, tot = t.first + t.again + t.out, k = v => Math.round(v/1000).toLocaleString('en-GB') + 'k';
    $('sf-say').innerHTML = p.measured ? '' :
      `This question sends and receives about <b>${k(tot)} tokens</b>, of which only ${k(t.out)} are the model writing. The rest is it reading:
       your table definitions, then its own earlier steps, again and again. ${p.wh > p.ai
         ? 'Here the warehouse costs more than the AI, so auto-suspend and query size matter more than the model.'
         : 'Here the AI costs more than the warehouse, so the model and the number of steps matter most.'}`;

    // --- same work on every model
    const all = D.models.map(x => ({ x, v:price({...S, measured:0}, x, region) })).map(o => ({ ...o, c:(o.v.ai + o.v.wh)*vol }));
    const max = Math.max(...all.map(o => o.c));
    $('sf-models').innerHTML = all.map(o => `<button type="button" data-m="${o.x.id}" aria-pressed="${o.x.id === S.model}">
        <span class="n">${o.x.name}</span><span class="b"><i style="width:${o.v.wh*vol/max*100}%;background:#1B7F5C"></i><i style="width:${o.v.ai*vol/max*100}%;background:#2F78B0"></i></span><span class="c">${big(o.c)}</span></button>`).join('');

    // --- steps curve
    const N = Math.max(30, Math.ceil(S.steps/10)*10), xs = Array.from({length:N}, (_, i) => i+1);
    const at = (n, f) => +(price({...S, steps:n, measured:0}, m, region)[f]).toFixed(5);
    MMURR_CHART.line($('sf-curve'), {
      label:`AI cost of one question on ${m.name}, by number of steps, with and without prompt caching`,
      labels: xs.map(String), yTitle:'AI cost of one question, by steps taken', yFmt:small, height:280,
      series: [
        { name:'No caching', data:xs.map(n => at(n, 'high')), color:'#A3262A', dash:true },
        { name:'Caching always applies', data:xs.map(n => at(n, 'ai')), color:'#2F78B0' },
      ],
      tipExtra: i => i+1 === Math.round(S.steps) ? 'your current setting' : null,
    });
    const now = price({...S, measured:0}, m, region), half = price({...S, measured:0, steps:Math.max(1, S.steps/2)}, m, region);
    $('sf-curve-say').innerHTML = `Halving the steps here cuts the AI cost of a question by <b>${pct(now.ai - half.ai, now.ai)}</b> with caching, and by
      <b>${pct(now.high - half.high, now.high)}</b> without it.`;

    $('sf-eg').textContent = D.kinds[S.kind].eg;
    $('sf-wh-note').textContent = `${D.platform[region].place}, On Demand: $${D.platform[region][S.edition].toFixed(2)} a Platform Credit`;
    save();
  }

  // --- shareable link: the settings live in the address after the # -----------
  function save(){
    const q = new URLSearchParams(); for(const k of Object.keys(S)) q.set(k, S[k]);
    try{ history.replaceState(null, '', '#' + q); }catch(e){ /* file:// */ }
  }
  function load(){
    const q = new URLSearchParams(location.hash.slice(1)), ok = {
      kind:Object.keys(D.kinds), surface:['coco','cowork'], model:D.models.map(m => m.id), route:Object.keys(D.aiCredit),
      edition:['standard','enterprise','critical'], wh:Object.keys(D.warehouse) };
    if(ok.kind.includes(q.get('kind'))){ S.kind = q.get('kind'); applyKind(); }
    for(const k of Object.keys(S)){
      if(!q.has(k) || k === 'kind') continue;
      if(ok[k]){ if(ok[k].includes(q.get(k))) S[k] = q.get(k); }
      else { const v = parseFloat(q.get(k)); if(v >= 0 && v < 1e7) S[k] = v; }
    }
  }
  function sync(){
    document.querySelectorAll('[data-num]').forEach(i => { if(document.activeElement !== i) i.value = S[i.dataset.num] || (i.dataset.num === 'measured' ? '' : 0); });
    document.querySelectorAll('[data-pick]').forEach(b => { b.setAttribute('aria-pressed', S[b.parentNode.dataset.for] === b.dataset.pick); });
    $('sf-model').value = S.model; $('sf-edition').value = S.edition; $('sf-wh').value = S.wh;
  }
  function init(){
    load();
    $('sf-model').innerHTML = D.models.map(m => `<option value="${m.id}">${m.name}</option>`).join('');
    $('sf-kind').innerHTML = Object.entries(D.kinds).map(([k, v]) => `<button type="button" data-pick="${k}">${v.label}</button>`).join('');
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-pick]'), m = e.target.closest('[data-m]');
      if(b){ S[b.parentNode.dataset.for] = b.dataset.pick; if(b.parentNode.dataset.for === 'kind') applyKind(); sync(); draw(); }
      if(m){ const id = m.dataset.m; S.model = id; sync(); draw(); document.querySelector(`[data-m="${id}"]`).focus(); }
    });
    document.querySelectorAll('[data-num]').forEach(i => i.addEventListener('input', () => { S[i.dataset.num] = Math.max(0, parseFloat(i.value) || 0); draw(); }));
    ['model','edition','wh'].forEach(k => $('sf-'+k).addEventListener('change', e => { S[k] = e.target.value; draw(); }));
    $('sf-copy').addEventListener('click', () => navigator.clipboard.writeText($('sf-sql').textContent).then(() => {
      $('sf-copy').textContent = 'Copied'; setTimeout(() => $('sf-copy').textContent = 'Copy query', 1600); }).catch(() => {}));
    $('sf-rates').innerHTML = D.models.map(m => { const f = a => a.map(v => v == null ? 'none' : v).join(' / ');
      return `<tr><td>${m.name}</td><td class="v" data-l="CoCo">${f(m.coco)}</td><td class="v" data-l="CoWork">${f(m.cowork)}</td></tr>`; }).join('');
    MMURR_REGION.onChange(draw);
    sync(); draw();
  }
  document.addEventListener('DOMContentLoaded', init);

  // self-check, local only
  if(['localhost','127.0.0.1',''].includes(location.hostname)){
    const s = { ...S, ...D.kinds.analysis, surface:'coco' }, t = tokens(s);
    console.assert(t.first === 25000 + 7*2600 && t.again === 7*25000 + 2600*21 && t.out === 4800, 'token formula');
    let sum = 0; for(let i = 0; i < 8; i++) sum += 25000 + i*2600;
    console.assert(t.first + t.again === sum, 'first read + re-reads = every token sent');
    console.assert(D.models.every(m => { const c = credits(s, m); return c.uncached > c.total; }), 'no caching always costs more');
    console.assert(tokens({...s, steps:1}).again === 0, 'one step re-reads nothing');
    console.assert(D.platform.UK.enterprise === MMURR_DATA.seat.credit.UK && D.platform.EU.enterprise === MMURR_DATA.seat.credit.EU, 'credit price agrees with the calculator');
  }
})();
