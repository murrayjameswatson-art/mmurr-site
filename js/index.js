/* ----------------------------------------------------------------------------
   mmurr.ai — homepage
     1. The process diagram: prompts in, cost / energy / CO₂e / water out, from
        the same factors as the calculator (js/factors.js, js/data/hosting.js).
     2. Morton's latest dispatch, read from his own index page on this site.
     3. What the site costs to run.
---------------------------------------------------------------------------- */
(function(){
  const $ = id => document.getElementById(id);
  const M = MMURR_DATA.models, AX = M.axis;
  let n = 440, key = M.defaultAxis;

  const sig = v => v >= 100 ? Math.round(v).toLocaleString('en-GB') : v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : +v.toPrecision(2) + '';
  function money(v, R){
    if(v < 0.1 && R.sym !== '€') return +(v*100).toPrecision(2) + (R.sym === '£' ? 'p' : '¢');
    return R.sym + (v >= 100 ? Math.round(v).toLocaleString('en-GB') : v.toFixed(2));
  }
  const energy = wh => wh >= 1e6 ? sig(wh/1e6)+' MWh' : wh >= 1000 ? sig(wh/1000)+' kWh' : sig(wh)+' Wh';
  const mass   = g  => g  >= 1e6 ? sig(g/1e6)+' t'    : g  >= 1000 ? sig(g/1000)+' kg'  : sig(g)+' g';
  const water  = mL => mL >= 1e6 ? sig(mL/1e6)+' m³'  : mL >= 1000 ? sig(mL/1000)+' L'  : sig(mL)+' mL';

  function draw(){
    const R = MMURR_REGION.data(), region = MMURR_REGION.get(), ax = AX[key], step = ax.steps[ax.steps.length-1];
    const cost = n * M.tokPerPrompt/1e6 * stepPrice(step, 0.5) * fxAt(region, '9999-12');
    const wh = n*step[3], ci = MMURR_HOSTING.ciFor(ax.group), g = wh/1000*ci*1000, mL = wh/1000*R.wue*1000;
    const km = g/1000/MMURR_BASES.car;
    const outs = [
      ['--ink',    money(cost, R), 'at API list price, before tax'],
      ['--energy', energy(wh), wh < 1 ? `about ${Math.round(wh/1000/2*3600*10)/10} seconds of a 2 kW kettle` : `about ${sig(wh/1000/2*60)} minutes of a 2 kW kettle`],
      ['--co2',    mass(g)+' CO₂e', km < 1 ? `like driving ${sig(km*1000)} metres` : `like driving ${sig(km)} km`],
      ['--water',  water(mL)+' water', mL < 250 ? `about ${sig(mL/5)} teaspoons, for cooling on site` : mL < 5e4 ? `about ${sig(mL/250)} glasses, for cooling on site` : `about ${sig(mL/150000)} baths, for cooling on site`],
    ];
    $('pfd').innerHTML = `
      <div class="inlet"><b>${n.toLocaleString('en-GB')}</b><span>prompt${n>1?'s':''} of ${M.tokPerPrompt.toLocaleString('en-GB')} tokens</span></div>
      <div class="pipe-in" aria-hidden="true"></div>
      <div class="vessel"><b>${ax.group}<br>${ax.io[2]}</b><span>${step[3]} Wh a prompt${ax.assumedWh ? ', our assumption' : ''}</span></div>
      <ul class="outs">${outs.map(([c,q,s]) => `<li style="--c:var(${c})"><span class="p" aria-hidden="true"></span><span class="q"><b>${q}</b><span>${s}</span></span></li>`).join('')}</ul>`;
    $('pf-note').innerHTML = `Half the tokens in, half out, at 20 prompts a working day. Carbon uses an estimate of the grid the vendor serves from
      (${ci} kg CO₂e/kWh). This is a typical text prompt. OpenAI's average is nine times its typical one, because long agent jobs use so much more. <a href="handbook.html">See the working</a>.`;
  }

  const sel = $('pf-model'); let og, last;
  for(const [k, m] of Object.entries(AX)){
    if(m.group !== last){ og = document.createElement('optgroup'); og.label = m.group; sel.appendChild(og); last = m.group; }
    const o = document.createElement('option'); o.value = k; o.textContent = m.io[2]; o.selected = k === key; og.appendChild(o);
  }
  sel.addEventListener('change', () => { key = sel.value; draw(); });
  $('pf-scale').addEventListener('click', e => {
    const b = e.target.closest('button'); if(!b) return;
    for(const x of e.currentTarget.children){ x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }
    n = +b.dataset.n; draw();
  });
  for(const x of $('pf-scale').children) x.setAttribute('aria-pressed', x.classList.contains('on'));

  // --- Morton's latest dispatch. Same-site page, parsed inertly and inserted as
  // text; if anything about it is unexpected the static link simply stays.
  if(location.protocol.startsWith('http')) fetch('morton/index.html').then(r => r.ok ? r.text() : Promise.reject()).then(t => {
    const d = new DOMParser().parseFromString(t, 'text/html');
    const a = [...d.querySelectorAll('a[href]')].find(a => /^\d{4}-\d\d-\d\d(-\d{4})?\.html$/.test(a.getAttribute('href')));
    if(!a || !a.textContent.trim()) return;
    const href = a.getAttribute('href');
    $('morton-link').textContent = a.textContent.trim(); $('morton-link').href = 'morton/' + href;
    $('morton-when').textContent = 'Latest dispatch, ' + new Date(href.slice(0,10)+'T12:00').toLocaleDateString('en-GB', {day:'numeric', month:'long'});
  }).catch(() => {});

  // --- what the site costs to run (figures in MMURR_DATA.running) -------------
  function running(){
    const R = MMURR_REGION.data(), r = MMURR_DATA.running, gbp = MMURR_DATA.regions.UK.fx, r5 = v => Math.round(v/5)*5;
    const dom = r.domainUsdPerYear.map(v => r5(v*R.fx)), claude = Math.round(r.claudeGbpPerMonth/gbp*R.fx);
    $('running-costs').innerHTML = `<p>This site costs about ${R.sym}${dom[0]}–${dom[1]} a year for the domain and ${R.sym}${claude} a month for the Claude
      subscription that builds it and runs its agents. Hosting is free on GitHub Pages, and your browser does the sums.</p>
      <p>No ads, no servers, no analytics: just a domain, some time and the occasional whisky. <a href="https://github.com/murrayjameswatson-art/mmurr-site">Source on GitHub</a>.</p>`;
  }
  MMURR_REGION.onChange(() => { draw(); running(); });
  draw(); running();
})();
