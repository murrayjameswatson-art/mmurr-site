/* ----------------------------------------------------------------------------
   mmurr.ai — Model Evolution (evolution.html)

   One date drives everything: the readouts, the cursor on each chart and which
   marks are faded. Data: js/data/evolution.js (hand-kept history), js/data/eci.js
   (refreshed daily), joined by model name. Charts are drawn at real size.
---------------------------------------------------------------------------- */
(function(){
  const E = window.MMURR_EVO, I = window.MMURR_ECI, $ = id => document.getElementById(id);
  const TPP = MMURR_DATA.models.tokPerPrompt, DAY = 864e5;
  const T = s => Date.parse(s + 'T00:00Z');
  const START = T('2023-03-14'), NOW = Math.max(T(new Date().toISOString().slice(0,10)), START + DAY);
  const LAB = { OpenAI:{c:'#2F78B0', s:'circle'}, Anthropic:{c:'#A3262A', s:'square'}, Google:{c:'#C99700', s:'tri'}, Other:{c:'#4F6359', s:'ring'} };
  const short = n => n.replace(/ \((?:Mar|Jun|Nov|May|Sept?|Feb|Aug|Jul|Dec|Oct|Jan) \d{4}\)$/, '').replace(/^Claude /, '');
  const full = n => n.replace(/ \([A-Z][a-z]+ \d{4}\)$/, '');
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const guess = n => /^(GPT|o\d|ChatGPT)/.test(n) ? 'OpenAI' : /^Claude/.test(n) ? 'Anthropic' : /^(Gemini|PaLM|Gemma)/.test(n) ? 'Google' : 'Other';

  // --- join ------------------------------------------------------------------
  const score = new Map(I.rows.map(r => [r[0], r]));
  const metrName = n => full(n).replace(/^GPT-4o$/, 'GPT-4o');
  const metr = new Map(E.metr.rows.map(r => [r[0], r]));
  const models = E.models.map(([name, lab, date, pin, pout, conf, note]) => ({
    name, lab, date, t:T(date), pin, pout, conf, note, usd:pin == null ? null : (pin+pout)/2*TPP/1e6, off:E.off[name] ? T(E.off[name]) : Infinity,
    eci:score.has(name) ? score.get(name)[2] : null, lo:score.has(name) ? score.get(name)[3] : null, hi:score.has(name) ? score.get(name)[4] : null,
    metr:metr.get(metrName(name)) || null }));
  const known = new Set(models.map(m => m.name));
  // every indexed model goes on the capability chart; the tracked ones carry the detail
  const all = models.filter(m => m.eci != null).concat(I.rows.filter(r => !known.has(r[0])).map(r => ({ name:r[0], lab:guess(r[0]), date:r[1], t:T(r[1]), eci:r[2], lo:r[3], hi:r[4], extra:true })))
    .filter(m => m.t >= START && m.t <= NOW).sort((a,b) => a.t - b.t);
  const best = []; let top = -1; for(const m of all) if(m.eci > top){ top = m.eci; best.push(m); }
  const bestTracked = t => models.filter(m => m.usd != null && m.eci != null && m.t <= t && m.off > t).sort((a,b) => b.eci - a.eci)[0];
  const metrAt = t => E.metr.rows.filter(r => T(r[2]) <= t).sort((a,b) => b[3] - a[3])[0];
  const cheapest = (level, t) => models.filter(m => m.usd != null && m.eci != null && m.eci >= level && m.t <= t && m.off > t).sort((a,b) => a.usd - b.usd)[0];

  // --- formats ----------------------------------------------------------------
  let R, fx;
  const money = usd => { const v = usd*fx; if(R.sym === '€') return '€' + (v >= .01 ? v.toFixed(3) : +v.toPrecision(2)); const p = v*100; return (p >= 10 ? p.toFixed(0) : +p.toPrecision(2)) + (R.sym === '£' ? 'p' : '¢'); };
  const dur = m => m < 1 ? Math.round(m*60) + ' seconds' : m < 90 ? Math.round(m) + ' minutes' : m < 60*100 ? (m/60 < 10 ? +(m/60).toFixed(1) : Math.round(m/60)) + ' hours' : Math.round(m/60).toLocaleString('en-GB') + ' hours';
  const month = t => new Date(t).toLocaleDateString('en-GB', { month:'long', year:'numeric', timeZone:'UTC' });
  const day = t => new Date(t).toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric', timeZone:'UTC' });
  const times = x => x >= 10 ? Math.round(x).toLocaleString('en-GB') : (+x.toFixed(1)).toString();

  // --- SVG helpers --------------------------------------------------------------
  const NS = 'http://www.w3.org/2000/svg';
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for(const k in a) if(a[k] != null) e.setAttribute(k, a[k]); if(p) p.appendChild(e); return e; };
  const text = (p, x, y, s, a = {}) => { const e = el('text', { x, y, ...a }, p); e.textContent = s; return e; };
  function mark(p, lab, x, y, r, cls){
    const L = LAB[lab] || LAB.Other;
    if(L.s === 'square') return el('rect', { x:x-r*.9, y:y-r*.9, width:r*1.8, height:r*1.8, fill:L.c, class:cls }, p);
    if(L.s === 'tri') return el('path', { d:`M${x} ${y-r*1.15}L${x+r*1.1} ${y+r*.8}L${x-r*1.1} ${y+r*.8}Z`, fill:L.c, class:cls }, p);
    if(L.s === 'ring') return el('circle', { cx:x, cy:y, r:r*.75, fill:'#F5F7F4', stroke:L.c, 'stroke-width':1.5, class:cls }, p);
    return el('circle', { cx:x, cy:y, r, fill:L.c, class:cls }, p);
  }
  // Frame with a shared time axis. opts: h, y ticks [[value,label]], yOf, padL
  function frame(host, o){
    const box = host.querySelector('.plot') || host.appendChild(Object.assign(document.createElement('div'), { className:'plot svgc-plot' }));
    box.innerHTML = '';
    const W = Math.max(260, box.clientWidth), small = W < 560, H = small ? (o.hs || 300) : o.h, m = { l:o.padL, r:small ? 10 : 18, t:14, b:26 };
    const svg = el('svg', { viewBox:`0 0 ${W} ${H}`, role:'img', 'aria-label':o.label }, box);
    const x = t => m.l + (t-START)/(NOW-START)*(W-m.l-m.r), y = v => m.t + (1-o.yOf(v))*(H-m.t-m.b);
    for(const [v, l] of o.ticks){ el('line', { class:'grid', x1:m.l, x2:W-m.r, y1:y(v), y2:y(v) }, svg); text(svg, m.l-7, y(v)+4, l, { 'text-anchor':'end' }); }
    for(let yr = 2024; T(yr+'-01-01') < NOW; yr++){ const xx = x(T(yr+'-01-01')); el('line', { class:'grid', x1:xx, x2:xx, y1:m.t, y2:H-m.b }, svg);
      const mid = Math.min(NOW, T((yr+1)+'-01-01')); if(x(mid)-xx > 34) text(svg, (xx+x(mid))/2, H-8, yr, { 'text-anchor':'middle' }); }
    text(svg, (m.l+x(T('2024-01-01')))/2, H-8, '2023', { 'text-anchor':'middle' });
    const tip = Object.assign(document.createElement('div'), { className:'svgc-tip', hidden:true }); box.appendChild(tip);
    return { svg, x, y, W, H, m, small, box, tip };
  }
  // nearest-mark tooltip: works for mouse, touch and pen
  function hover(f, pts){
    let hot;
    const off = () => { f.tip.hidden = true; if(hot) hot.classList.remove('hot'); };
    f.svg.addEventListener('pointermove', go); f.svg.addEventListener('pointerdown', go); f.svg.addEventListener('pointerleave', off);
    function go(ev){
      const b = f.svg.getBoundingClientRect(), k = f.W/b.width, px = (ev.clientX-b.left)*k, py = (ev.clientY-b.top)*k;
      let n = null, d = 45*45; for(const p of pts){ const q = (p.x-px)**2 + (p.y-py)**2; if(q < d){ d = q; n = p; } }
      off(); if(!n) return;
      hot = n.el; if(hot) hot.classList.add('hot');
      f.tip.innerHTML = n.html; f.tip.hidden = false;
      const w = f.tip.offsetWidth, h = f.tip.offsetHeight, X = n.x/k, Y = n.y/k;
      f.tip.style.left = Math.max(w/2, Math.min(b.width-w/2, X)) + 'px'; f.tip.style.top = (Y-12-h < 0 ? Y+h+16 : Y-12) + 'px';
    }
  }
  // labels that never overlap: first come, first placed
  function labeller(f){ const used = [];
    return (x, y, s, prefer = 'up') => { const w = s.length*6.1+8;
      const spots = prefer === 'up' ? [[x,y-11,'middle'],[x,y+20,'middle'],[x-9,y+4,'end'],[x+9,y+4,'start']] : [[x,y+20,'middle'],[x,y-11,'middle'],[x-9,y+4,'end'],[x+9,y+4,'start']];
      for(let [lx, ly, a] of spots){
        if(a === 'middle') lx = Math.max(f.m.l+w/2, Math.min(f.W-f.m.r-w/2+6, lx));
        const x0 = a === 'middle' ? lx-w/2 : a === 'end' ? lx-w : lx, b = [x0, ly-12, x0+w, ly+4];
        if(b[0] < f.m.l || b[2] > f.W+4 || b[1] < 0 || used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1])) continue;
        used.push(b); text(f.svg, lx, ly, s, { class:'lab', 'text-anchor':a }); return true; }
      return false; }; }
  const cursor = (f, t) => { if(t < NOW - 20*DAY) el('line', { class:'now', x1:f.x(t), x2:f.x(t), y1:f.m.t, y2:f.H-f.m.b }, f.svg); };

  // --- charts --------------------------------------------------------------------
  let at = NOW;
  function drawEci(){
    const lo = 100, hi = Math.ceil((top+2)/10)*10, ticks = []; for(let v = lo; v <= hi; v += 10) ticks.push([v, String(v)]);
    const f = frame($('c-eci'), { h:430, hs:360, padL:34, ticks, yOf:v => (v-lo)/(hi-lo), label:'Epoch Capabilities Index score by model release date, with the best score so far' });
    cursor(f, at);
    let d = '', prev; for(const b of best){ if(b.t > at) break; d += prev ? `H${f.x(b.t)}V${f.y(b.eci)}` : `M${f.x(b.t)} ${f.y(b.eci)}`; prev = b; }
    if(prev) el('path', { class:'best', d:d + `H${f.x(at)}` }, f.svg);
    const pts = all.map(m => { const x = f.x(m.t), y = f.y(m.eci), later = m.t > at;
      const e = mark(f.svg, m.lab, x, y, m.extra ? 3.4 : 5, later ? 'later' : m.extra ? 'minor' : '');
      if(m.extra && !later) e.setAttribute('opacity', .55);
      return { x, y, el:e, html:`<b>${esc(full(m.name))}</b><br>${day(m.t)}<br>Index ${m.eci.toFixed(0)}${m.lo ? ` (${m.lo.toFixed(0)} to ${m.hi.toFixed(0)})` : ''}${m.usd ? `<br>${money(m.usd)} a prompt at launch` : ''}` }; });
    const lab = labeller(f), marks = best.filter(b => !b.extra && b.t <= at);
    const keep = f.small ? marks.filter((_, i) => i === marks.length-1 || i % 3 === 0) : marks;
    for(const b of [...keep].reverse()) lab(f.x(b.t), f.y(b.eci), short(b.name));
    hover(f, pts);
    $('say-eci').innerHTML = (() => { const g = best[0], n = [...best].reverse().find(b => b.t <= at); if(!n || n === g) return `GPT-4 is the best model on this date. Move the date forward to see what overtakes it.`;
      return `By ${month(at)} the best score belongs to <b>${esc(full(n.name))}</b> at ${n.eci.toFixed(0)}, up from GPT-4's ${g.eci.toFixed(0)}.${n.usd == null && !n.extra ? ' It is not on general sale.' : ''} The lead has changed hands or been extended ${best.filter(b => b.t <= at).length - 1} times.`; })();
  }
  const REF = [[1,'1 min'],[15,'15 min'],[60,'1 hour'],[480,'1 day'],[2400,'1 week'],[10080,'1 month']];
  function drawMetr(){
    const lo = Math.log(2), hi = Math.log(14000);
    const f = frame($('c-metr'), { h:380, hs:340, padL:50, ticks:REF.filter(r => r[0] >= 2), yOf:v => (Math.log(Math.max(2, Math.min(14000, v)))-lo)/(hi-lo), label:'Length of task an agent finishes half the time, by release date, on a scale where each step multiplies the time' });
    cursor(f, at);
    const pts = E.metr.rows.map(([n, l, d, v, a, b]) => { const t = T(d), x = f.x(t), y = f.y(v), g = el('g', { class:t > at ? 'later' : null }, f.svg);
      el('line', { class:'ci', x1:x, x2:x, y1:f.y(a), y2:f.y(b), stroke:LAB[l].c }, g);
      if(b > 14000) el('path', { d:`M${x-4} ${f.m.t+5}L${x} ${f.m.t-1}L${x+4} ${f.m.t+5}`, fill:'none', stroke:LAB[l].c, 'stroke-width':1.5 }, g);
      return { x, y, t, n, el:mark(g, l, x, y, 5.5), html:`<b>${esc(n)}</b><br>${day(t)}<br>Task length at half success: ${dur(v)}<br><span class="dim">95% range ${dur(a)} to ${dur(b)}</span>` }; });
    const lab = labeller(f); const want = f.small ? ['GPT-4o','GPT-5','GPT-6 Astra','o1'] : ['GPT-4o','o1','GPT-5','Claude Opus 4.5','GPT-6 Astra','Claude Fable 5','GPT-5.5'];
    for(const n of want){ const p = pts.find(p => p.n === n); if(p && p.t <= at) lab(p.x-6, p.y+1, short(p.n), 'side'); }
    hover(f, pts);
  }
  const LEVELS = [['GPT-4 (Mar 2023)','as good as GPT-4','#2F78B0'], ['GPT-5','as good as GPT-5','#A3262A']];
  function series(level){
    // walk every launch and retirement; note each time the cheapest model on sale changes
    const out = [], days = [...new Set(models.flatMap(m => [m.t, m.off]))].filter(t => t <= NOW).sort((a,b) => a-b);
    for(const t of days){ const c = cheapest(level, t), last = out[out.length-1]; if(c && (!last || last.m !== c)) out.push({ m:c, t, name:c.name, usd:c.usd, up:!!last && c.usd > last.usd }); }
    return out;
  }
  function drawCost(){
    const S = LEVELS.map(([n, l, c]) => ({ l, c, base:models.find(m => m.name === n) })).map(s => ({ ...s, pts:series(s.base.eci) }));
    const vals = S.flatMap(s => s.pts.map(p => p.usd)), hi = Math.log(Math.max(...vals)*1.6), lo = Math.log(Math.min(...vals)/1.6);
    const ticks = [.1,.01,.001,.0001].map(v => v/fx).filter(v => Math.log(v) < hi && Math.log(v) > lo).map(v => [v, money(v)]);
    const f = frame($('c-cost'), { h:360, hs:320, padL:44, ticks, yOf:v => (Math.log(v)-lo)/(hi-lo), label:'Cheapest price of one prompt at a fixed level of ability, by date, on a scale where each line is ten times the one below' });
    cursor(f, at); const lab = labeller(f), pts = [];
    for(const s of S){ let d = '', last; const vis = s.pts.filter(p => p.t <= at);
      vis.forEach((p, i) => { d += i ? `H${f.x(p.t)}V${f.y(p.usd)}` : `M${f.x(p.t)} ${f.y(p.usd)}`; last = p; });
      if(last) el('path', { d:d + `H${f.x(at)}`, fill:'none', stroke:s.c, 'stroke-width':2.5 }, f.svg);
      for(const p of s.pts){ const x = f.x(p.t), y = f.y(p.usd); const e = el('circle', { cx:x, cy:y, r:5, fill:'#F5F7F4', stroke:s.c, 'stroke-width':2.5, class:p.t > at ? 'later' : null }, f.svg);
        pts.push({ x, y, el:e, html:`<b>${esc(full(p.name))}</b><br>${p.up ? 'Cheapest from ' : ''}${day(p.t)}${p.up ? ', when a<br>cheaper model was retired' : ''}<br>${money(p.usd)} a prompt<br><span class="dim">cheapest on sale ${s.l}</span>` }); } }
    for(const s of S){ const v = s.pts.filter(p => p.t <= at); if(v.length) lab(f.x(v[0].t)+ (f.small ? 30 : 40), f.y(v[0].usd), s.l[0].toUpperCase()+s.l.slice(1)); }
    for(const s of S) for(const p of [...s.pts.filter(p => p.t <= at)].reverse()) lab(f.x(p.t), f.y(p.usd), short(p.name), 'down');
    hover(f, pts);
    $('say-cost').innerHTML = S.map(s => { const v = s.pts.filter(p => p.t <= at), a = v[0], b = v[v.length-1]; if(!a) return ''; if(a === b) return `The first model ${s.l} cost <b>${money(a.usd)}</b> a prompt.`;
      return `An index score ${s.l.replace('as good as','as high as')}'s cost <b>${money(a.usd)}</b> a prompt when it arrived. The cheapest model on sale that matches it is ${esc(full(b.name))} at <b>${money(b.usd)}</b>, <b>${times(a.usd/b.usd)} times</b> less.${v.some(p => p.up) ? ' The line steps up where a cheaper model was switched off.' : ''}`; }).filter(Boolean).join(' ')
      + ` A matching score is an average over many tests. It doesn't promise the same result on your task.`;
  }
  function drawEnergy(){
    const f = frame($('c-energy'), { h:270, hs:270, padL:50, ticks:[0,1,2,3].map(v => [v, v + ' Wh']), yOf:v => v/3.4, label:'Published electricity use of one request, by date' });
    cursor(f, at); const lab = labeller(f), pts = [];
    const oa = E.energy.filter(e => e[0] === '2026-07-15'); if(T('2026-07-15') <= at) el('line', { x1:f.x(T('2026-07-15')), x2:f.x(T('2026-07-15')), y1:f.y(oa[0][1]), y2:f.y(oa[1][1]), stroke:'#B83A06', 'stroke-width':1.5, 'stroke-dasharray':'3 3' }, f.svg);
    for(const [d, v, who, what, conf] of E.energy){ const x = f.x(T(d)), y = f.y(v), later = T(d) > at;
      const e = el('circle', { cx:x, cy:y, r:6, fill:conf === 's' ? '#B83A06' : '#F5F7F4', stroke:'#B83A06', 'stroke-width':2.5, class:later ? 'later' : null }, f.svg);
      pts.push({ x, y, el:e, later, html:`<b>${esc(who)}: ${v} Wh</b><br>${d === '2026-07-15' ? 'July 2026' : day(T(d))}<br><span class="dim">${esc(what).replace(/(.{42}\S*) /g, '$1<br>')}</span>` });
      }
    for(const i of [6, 5, 0, 3, 1, 2, 4].filter(i => E.energy[i])){ const [d, v, who] = E.energy[i]; if(T(d) <= at) lab(f.x(T(d)), f.y(v), f.small ? String(v) : `${who} ${v}`); }
    hover(f, pts);
  }

  // --- readouts ---------------------------------------------------------------------
  function readouts(){
    const g = models[0], b = bestTracked(at), h = metrAt(at), c = cheapest(g.eci, at);
    const en = E.energy.filter(e => T(e[0]) <= at), typ = [...en].reverse().find(e => !/average/.test(e[2])), avg = en.find(e => /average/.test(e[2]));
    const x = (a, z) => a/z >= 1.15 ? `${times(a/z)} times less than GPT-4 cost at launch` : 'the starting point';
    const rows = [
      ['--ink', 'Highest-scoring model on sale', esc(full(b.name)), b === g ? `scores ${g.eci.toFixed(0)}: the starting point` : `scores ${b.eci.toFixed(0)}, against GPT-4's ${g.eci.toFixed(0)}`],
      ['--power', 'Longest task it finishes half the time', h ? dur(h[3]) : 'Not measured', h ? `measured on ${esc(h[0])}` : 'METR\'s current tests start with GPT-4o in May 2024'],
      ['--violet', 'Cheapest prompt at GPT-4 level', money(c.usd), c === g ? `${esc(full(g.name))}, the only one there is` : `${esc(full(c.name))}: ${x(g.usd, c.usd)}`],
      ['--energy', 'Electricity for a typical prompt', typ ? typ[1] + ' Wh' : 'Nothing published', typ ? `${esc(typ[2].replace(', typical',''))}${typ[4] === 's' ? ', measured' : /estimate/.test(typ[2]) ? '' : ', an estimate'}${avg ? `. OpenAI's average is ${avg[1]} Wh` : ''}` : 'the first estimate came in October 2023'],
    ];
    $('tm-out').innerHTML = rows.map(([c, k, v, s]) => `<div style="--c:var(${c})"><dt>${k}</dt><dd>${v}<small>${s}</small></dd></div>`).join('');
    $('tm-date').textContent = at >= NOW ? 'Today' : month(at);
    $('tm').setAttribute('aria-valuetext', at >= NOW ? 'Today' : month(at));
    document.querySelectorAll('#tm-jump button').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.t - at) < DAY*2));
  }

  // --- release log --------------------------------------------------------------------
  let labF = 'All', open = false;
  const offNote = m => m.off <= NOW && !/Retired/.test(m.note || '') ? 'Retired ' + day(m.off) : '';
  function log(){
    const rows = models.filter(m => labF === 'All' || m.lab === labF).sort((a,b) => b.t - a.t || (b.usd - a.usd)), n = open ? rows.length : 12;
    $('log').innerHTML = rows.slice(0, n).map(m => `<tr><td>${esc(full(m.name))}${m.note || offNote(m) ? `<small>${esc([m.note, offNote(m)].filter(Boolean).join('. '))}</small>` : ''}</td><td data-l="Released">${day(m.t)}</td>
      <td data-l="Index">${m.eci == null ? 'not scored yet' : m.eci.toFixed(0)}</td><td data-l="Task length">${m.metr ? dur(m.metr[3]) : 'not tested'}</td>
      <td data-l="Prompt">${m.usd == null ? 'not on sale' : money(m.usd)}</td><td data-l="$ per 1M">${m.usd == null ? 'none' : m.pin + ' / ' + m.pout}${m.conf === 'v' ? '<span class="conf verify" title="From the public record, not re-checked">verify</span>' : ''}</td></tr>`).join('');
    const b = $('log-more'); b.hidden = rows.length <= 12; b.textContent = open ? 'Show the latest 12' : `Show all ${rows.length}`;
  }

  // --- wire ----------------------------------------------------------------------------
  function draw(){ readouts(); drawEci(); drawMetr(); drawCost(); drawEnergy(); }
  function money0(){ R = MMURR_REGION.data(); fx = fxAt(MMURR_REGION.get(), '9999-12'); }
  function init(){
    money0();
    const n = Math.round((NOW-START)/DAY); $('tm').max = n;
    const q = /^#(\d{4}-\d\d)$/.exec(location.hash); if(q){ const t = T(q[1]+'-15'); if(t > START && t < NOW) at = t; }
    $('tm').value = Math.round((at-START)/DAY);
    const jumps = [['GPT-4', START], ['End 2024', T('2024-12-31')], ['End 2025', T('2025-12-31')], ['Today', NOW]];
    $('tm-jump').innerHTML = jumps.map(([l, t]) => `<button type="button" data-t="${t}">${l}</button>`).join('');
    let raf; const go = t => { at = t; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { draw(); try{ history.replaceState(null, '', at >= NOW ? location.pathname : '#' + new Date(at).toISOString().slice(0,7)); }catch(e){} }); };
    $('tm').addEventListener('input', e => go(+e.target.value >= n ? NOW : START + e.target.value*DAY));
    $('tm-jump').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; $('tm').value = Math.round((b.dataset.t-START)/DAY); go(+b.dataset.t); });
    $('ev-key').innerHTML = Object.keys(LAB).map(l => `<span><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"></svg>${l === 'Other' ? 'Everyone else' : l}</span>`).join('') + '<span class="sub">Small, faint marks are models without a price in the list below.</span>';
    [...$('ev-key').querySelectorAll('svg')].forEach((s, i) => mark(s, Object.keys(LAB)[i], 7, 7, 5));
    $('log-lab').innerHTML = ['All', ...Object.keys(LAB)].map(l => `<button type="button" data-l="${l}" aria-pressed="${l === 'All'}">${l}</button>`).join('');
    $('log-lab').addEventListener('click', e => { const b = e.target.closest('button'); if(!b) return; labF = b.dataset.l; open = false; [...e.currentTarget.children].forEach(x => x.setAttribute('aria-pressed', x === b)); log(); });
    $('log-more').addEventListener('click', () => { open = !open; log(); });
    $('src-energy').innerHTML = E.energy.filter((e, i, a) => a.findIndex(z => z[5] === e[5]) === i).map(e => `<a href="${e[5]}" target="_blank" rel="noopener">${esc(e[2].replace(/, (typical|average)/, ''))}</a>`).join(', ');
    MMURR_REGION.onChange(() => { money0(); draw(); log(); });
    let w = 0; const box = $('c-eci'); draw(); log();
    if(window.ResizeObserver) new ResizeObserver(() => { if(box.clientWidth !== w){ w = box.clientWidth; draw(); } }).observe(box);
  }
  document.addEventListener('DOMContentLoaded', init);

  if(['localhost','127.0.0.1',''].includes(location.hostname)){
    const missing = models.filter(m => m.eci == null && NOW - m.t > 45*DAY); console.assert(!missing.length, 'no index score for: ' + missing.map(m => m.name).join(', '));
    console.assert(E.metr.rows.every(r => r[4] < r[3] && r[3] < r[5]), 'METR ranges bracket their estimate');
    console.assert(E.metr.rows.every(r => models.some(m => full(m.name) === r[0])), 'every METR model is in the history');
    console.assert(models.every((m, i) => !i || m.t >= models[i-1].t), 'history is in date order');
  }
})();
