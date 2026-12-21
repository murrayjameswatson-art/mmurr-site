/* ----------------------------------------------------------------------------
   mmurr.ai — price-page decision chart ("licence vs the model underneath")

   A second, distinct chart from the Blended Usage basket above (js/prices.js).
   It tells a different story: the licence price is flat, but the model riding
   under it is swapped repeatedly — the markers carry that. Hand-rolled SVG (no
   extra dependency); reads licence types + model lineage + region data from
   js/factors.js.

   Built up across phases:
     P3 (here)  — controls, flat licence line, backend markers, volume discount
     P4 (added) — energy / CO2e / water footprint overlay + reconciliation check
     P5/P6      — same-workload-on-API line + break-even
     (rework)   — header + cost notes moved into Licence/Cost-logic dropdowns
     (rework 2) — one "Licence type" dropdown spans enterprise SKUs AND personal
                  subscriptions; lag folded into the type; dual-mode slider
     (rework 3) — licence→model compatibility greys out the Main-model options;
                  x-axis scales to the licence's lifetime (no pre-launch API or
                  footprint correlations); break-even shaded zones; regional
                  local list prices where the vendor bills them; current API
                  $/token referenced weekly from LiteLLM (js/data/api-prices.js)
---------------------------------------------------------------------------- */
(function(){
  const svg = document.getElementById('labChart');
  if(!svg) return;                       // not on this page
  const M  = MMURR_DATA.models;
  const LT = MMURR_DATA.licenceTypes;
  const tip = document.getElementById('labTip');

  // --- state (region comes from MMURR_REGION) ------------------------------
  let type = 'list', licences = 1, override = 0, mainModel = M.defaultAxis;
  let ppd = M.defaultPpd;               // enterprise: prompts / user / day
  let usagePct = 50;                    // subscription: % of plan capacity
  const tokPerPrompt = M.tokPerPrompt;
  // API overlay on by default — a licence line alone is just a flat line;
  // the break-even against metered usage is the chart's whole point.
  const on = { api:true, energy:false, co2:false, water:false };    // overlays
  let ctx = null;   // last-drawn context, read by the hover handler

  const isSub = () => LT[type].kind === 'subscription';

  // Subscription benchmark: 100% usage = exhausting the plan's estimated
  // tokens in EVERY rolling window, restarting after the gap → 4 maxed
  // windows/day at 5h + 1h. windowMTok per plan is an editable ASSUMPTION
  // anchor in factors.js (vendors publish no exact token limits).
  const SW = MMURR_DATA.subscriptionWindows;
  const windowsPerDay = Math.floor(24 / (SW.windowHours + SW.gapHours));
  const maxPpdSub = () => LT[type].windowMTok*1e6 / tokPerPrompt * windowsPerDay;
  // prompts/day per licence — the single number both slider modes resolve to
  const promptsDay = () => isSub() ? usagePct/100 * maxPpdSub() : ppd;

  // Footprint per user per day for a given per-prompt Wh. Carbon uses the
  // served-from basis (vendor fleet / country grid / custom via MMURR_ENV,
  // T&D-aware); water stays on the region's WUE. Energy & water are per-prompt
  // and MUST NOT react to the traffic-mix slider (v2 §2.5).
  // PUE is the region's all-in 1.0 — NOT a >1 multiplier (that would double-count).
  function footprint(wh, R){
    const energyWh = promptsDay() * wh;              // Wh / user / day
    const ci = window.MMURR_ENV ? MMURR_ENV.ci(M.axis[mainModel].group) : R.grid;
    return {
      energy: energyWh,
      co2:   energyWh/1000 * R.pue * ci * 1000,      // g CO2e / user / day
      water: energyWh/1000 * R.wue * 1000,           // mL / user / day
    };
  }
  // Blended $/1M at the shared traffic mix; mix-locked steps stay at 50/50.
  const mix = () => window.MMURR_MIX ? MMURR_MIX.get() : 0.5;
  const priceOf = step => stepPrice(step, mix());

  // --- date + scale helpers ------------------------------------------------
  const D = s => { const [y,m] = s.split('-'); return new Date(+y, +m-1, 1).getTime(); };
  const addDays = (t,d) => t + d*864e5;
  const T0 = D('2024-01'), T1 = D(MMURR_DATA.models.chartEnd);   // current month; matched to the Blended Usage chart
  const NS = 'http://www.w3.org/2000/svg';
  // Drawn at real width on phones (so text keeps its size), capped at 760.
  let W=760, H=320, PL=52, PR=46;
  const PT=22, PB=34;
  function fit(){
    const w = svg.parentNode.clientWidth - 2*parseFloat(getComputedStyle(svg.parentNode).paddingLeft);
    W = w>0 ? Math.min(760, Math.round(w)) : 760;
    const small = W<560;
    H = small ? 280 : 320; PL = small ? 40 : 52; PR = small ? 10 : 46;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  }
  const el = (n,a) => { const e=document.createElementNS(NS,n); for(const k in a) e.setAttribute(k,a[k]); return e; };
  const txt = (cls,x,y,anchor,s) => { const e=el('text',{class:cls,x,y}); if(anchor) e.setAttribute('text-anchor',anchor); e.textContent=s; return e; };
  // latest lineage step at time t, shifted by this licence type's release lag
  const stepAt = (steps,t) => { let c=steps[0]; for(const s of steps){ if(addDays(D(s[0]),LT[type].lagDays)<=t) c=s; } return c; };
  const fmtMonth = t => new Date(t).toLocaleDateString('en-GB',{month:'short',year:'numeric'});

  // --- licence price --------------------------------------------------------
  // Enterprise types read the SKU's regional LIST price ('list' also gets the
  // volume EA discount). Subscriptions use the vendor's LOCAL list history for
  // the region when one exists (t.local — e.g. Google bills £ in the UK);
  // otherwise the USD fee history × the FX anchor (Anthropic & xAI bill USD
  // worldwide). A manual override beats everything.
  const usdAt = (series, tt) => { let v=null; for(const [m,p] of series){ if(D(m)<=tt) v=p; } return v; };
  const feeSeries = t => (t.local && t.local[MMURR_REGION.get()]) || t.usd;
  const feeIsLocal = t => !!(t.local && t.local[MMURR_REGION.get()]);
  // month key for a timestamp (local getters — toISOString can shift a month
  // across the UTC boundary) → feeds fxAt for per-month ECB conversion (v2 §9)
  const ymOf = tt => { const d = new Date(tt); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); };
  const fxCur = () => fxAt(MMURR_REGION.get(), '9999-12');
  function licencePrice(tt = T1){
    const t = LT[type];
    if(override > 0) return override;
    if(t.kind === 'subscription'){
      const u = usdAt(feeSeries(t), tt);
      if(u == null) return null;
      if(feeIsLocal(t)) return u;
      // billed USD: convert at the month's own ECB rate, plus consumer VAT for
      // usd_fx plans (regional consumer lists already include VAT) (§9.4)
      const vat = t.pricing_mode === 'usd_fx' ? subVat(MMURR_REGION.get()) : 1;
      return u * fxAt(MMURR_REGION.get(), ymOf(tt)) * vat;
    }
    const tbl = MMURR_DATA.seat[t.seatKey] || MMURR_DATA.seat.list;
    const base = tbl[MMURR_REGION.get()] ?? tbl.UK;
    return t.discount ? base*(1 - seatDiscount(licences)) : base;
  }
  // usd_fx display band (§0.3): $fee × each of the trailing-12-months' ECB
  // rates × VAT → [lo, hi]. Collapses to a point where no monthly series exists.
  function feeBand(t){
    const u = usdAt(t.usd, T1); if(u == null) return null;
    const region = MMURR_REGION.get(), vat = subVat(region);
    if(region !== 'UK' || !window.MMURR_FX){ const v = u*fxCur()*vat; return [v, v]; }
    const vals = MMURR_FX.months.slice(-12).map(k => u*MMURR_FX.series[k]*vat);
    return [Math.min(...vals), Math.max(...vals)];
  }

  // --- selects + slider -----------------------------------------------------
  function buildTypeSelect(){
    const sel = document.getElementById('lab-type'); sel.innerHTML='';
    let og=null, lastG=null;
    for(const k in LT){ const t=LT[k];
      if(t.group!==lastG){ og=document.createElement('optgroup'); og.label=t.group; sel.appendChild(og); lastG=t.group; }
      const o=document.createElement('option'); o.value=k; o.textContent=t.label;
      if(k===type) o.selected=true; og.appendChild(o);
    }
  }
  // Models NOT accessible under the selected licence are greyed out (disabled),
  // so the API/footprint comparison always pairs a licence with a model it can
  // actually run.
  function buildModelSelect(){
    const sel = document.getElementById('lab-model'); const R = MMURR_REGION.data();
    const allowed = LT[type].models;
    sel.innerHTML=''; let og=null, lastG=null;
    for(const k in M.axis){ const m=M.axis[k];
      if(m.group!==lastG){ og=document.createElement('optgroup'); og.label=m.group; sel.appendChild(og); lastG=m.group; }
      const o=document.createElement('option'); o.value=k;
      o.textContent=`${m.label} — ${m.io[2]} (${R.sym}${(m.io[0]*fxCur()).toFixed(2)}/${R.sym}${(m.io[1]*fxCur()).toFixed(2)} per 1M)`;
      if(!allowed.includes(k)){ o.disabled=true; o.title='Not available on this licence'; }
      if(k===mainModel) o.selected=true; og.appendChild(o);
    }
  }
  // One slider, two meanings: prompts/user/day for enterprise licences,
  // % of plan capacity for subscriptions (with the implied prompts/day shown
  // alongside so both quantities stay visible).
  function syncSlider(){
    const s   = document.getElementById('lab-ppd');
    const lab = document.getElementById('lab-ppdLab');
    const out = document.getElementById('lab-ppdOut');
    if(isSub()){
      s.min=0; s.max=100; s.step=1; s.value=usagePct;
      lab.textContent = 'Usage — % of plan capacity';
      out.textContent = `${usagePct}% ≈ ${Math.round(promptsDay()).toLocaleString()} prompts/day`;
    } else {
      s.min=2; s.max=120; s.step=1; s.value=ppd;
      lab.textContent = 'Prompts / user / day';
      out.textContent = ppd;
    }
  }

  // --- draw ----------------------------------------------------------------
  function draw(){
    fit();
    const R = MMURR_REGION.data();
    const t = LT[type];
    const am = M.axis[mainModel];
    const mdlAt = tt => stepAt(am.steps, tt);
    // markers show the lineage riding under THIS licence: the Copilot/GPT
    // backend for enterprise types, the plan's own model line for subscriptions
    const markers = isSub() ? M.axis[t.lineage].steps : M.backend;
    svg.innerHTML='';

    // Scaling x-axis: the domain starts where the licence's data starts, so a
    // late-launching plan (e.g. SuperGrok Heavy, Jul 2025) fills the chart
    // instead of leaving dead space — and the API/footprint lines can't show
    // correlations for months when the licence didn't exist.
    const t0 = isSub() ? Math.max(T0, D(feeSeries(t)[0][0])) : T0;
    const x = tt => PL + (tt-t0)/(T1-t0)*(W-PL-PR);
    const PTS = (()=>{ const a=[]; for(let tt=t0;tt<=T1;tt=addDays(tt,30)) a.push(tt);
      if(a[a.length-1]<T1) a.push(T1);      // always include the current month: the readouts use the last point
      return a; })();

    const price = licencePrice();          // at T1, for the readouts
    const lic = licences * price;
    const licAt = tt => { const p = licencePrice(tt); return p==null ? null : licences*p; };
    const licSeries = PTS.map(licAt);

    // same workload metered on the raw API, per month, in region currency (§4.5);
    // re-blended at the traffic-mix slider — so the break-even moves with it
    const apiAt = tt => licences * promptsDay() * 30 * tokPerPrompt/1e6 * priceOf(mdlAt(tt)) * fxAt(MMURR_REGION.get(), ymOf(tt));
    const apiSeries = PTS.map(apiAt);

    // Cost-axis anchor: enterprise anchors to the LICENCE (fixed) so the flat
    // line never moves as the slider slides; subscriptions anchor to the API
    // value at 100% usage (also a fixed reference) because that line can dwarf
    // the small fee. Clamp so a line above the top rides the edge.
    let maxCost = (lic * 2.6) || 1;
    if(isSub()){
      const maxRate = Math.max(...am.steps.map(priceOf));
      maxCost = Math.max(maxCost, licences * maxPpdSub() * 30 * tokPerPrompt/1e6 * maxRate * fxCur() * 1.15) || 1;
    }
    const clampY = y => Math.max(PT, Math.min(H-PB, y));
    const yC = v => clampY(H-PB - (v/maxCost)*(H-PT-PB));

    // gridlines + cost axis (region currency)
    for(let i=0;i<=4;i++){ const yy=PT+i*(H-PT-PB)/4;
      svg.appendChild(el('line',{class:'lab-gridline',x1:PL,x2:W-PR,y1:yy,y2:yy}));
      svg.appendChild(txt('lab-axis',PL-6,yy+3,'end', R.sym+Math.round(maxCost*(1-i/4)).toLocaleString())); }
    // x ticks: years for long spans, quarters when the domain is short
    const spanMonths = (T1-t0)/2592e6;
    if(spanMonths >= 20){
      for(let yr=new Date(t0).getFullYear(); yr<=new Date(T1).getFullYear(); yr++){ const tt=D(yr+'-01');
        if(tt>=t0 && tt<=T1) svg.appendChild(txt('lab-axis',x(tt),H-PB+16,'middle',String(yr))); }
    } else {
      const d=new Date(t0);
      while(d.getTime()<=T1){
        if([0,3,6,9].includes(d.getMonth()))
          svg.appendChild(txt('lab-axis',x(d.getTime()),H-PB+16,'middle',
            d.toLocaleDateString('en-GB',{month:'short',year:'2-digit'})));
        d.setMonth(d.getMonth()+1);
      }
    }

    // break-even shaded zones (behind everything): where the metered API is
    // cheaper than the licence vs where the licence wins
    if(on.api){
      const sign = i => { const l=licSeries[i]; return l==null ? 0 : (apiSeries[i]<l ? -1 : 1); };
      const zones=[]; let runStart=0, cur=sign(0);
      for(let i=1;i<=PTS.length;i++){
        const s = i<PTS.length ? sign(i) : NaN;
        if(s!==cur){ if(cur!==0 && i-1>runStart-0) zones.push([runStart,i-1,cur]); runStart=i; cur=s; }
      }
      for(const [a,b,sg] of zones){
        const x1=x(PTS[a]), x2=x(PTS[b]);
        if(x2-x1 < 2) continue;
        svg.appendChild(el('rect',{class: sg<0?'lab-zone-api':'lab-zone-lic', x:x1, y:PT, width:x2-x1, height:H-PT-PB}));
      }
      const widest = sg => zones.filter(z=>z[2]===sg)
        .sort((p,q)=>(x(PTS[q[1]])-x(PTS[q[0]]))-(x(PTS[p[1]])-x(PTS[p[0]])))[0];
      const za=widest(-1), zl=widest(1);
      if(za && x(PTS[za[1]])-x(PTS[za[0]]) > 80)
        svg.appendChild(txt('lab-zonelab zapi',(x(PTS[za[0]])+x(PTS[za[1]]))/2,H-PB-8,'middle','raw API cheaper'));
      if(zl && x(PTS[zl[1]])-x(PTS[zl[0]]) > 80)
        svg.appendChild(txt('lab-zonelab zlic',(x(PTS[zl[0]])+x(PTS[zl[1]]))/2,PT+12,'middle','licence wins'));
    }

    // footprint overlay (secondary scale, drawn behind the cost lines). Wh/prompt
    // steps at the MAIN MODEL's own dates (§4.4) — switching model moves it.
    const fpAt = tt => footprint(mdlAt(tt)[3], R);
    const series = { energy:PTS.map(tt=>fpAt(tt).energy), co2:PTS.map(tt=>fpAt(tt).co2), water:PTS.map(tt=>fpAt(tt).water) };
    const shown = ['energy','co2','water'].filter(k=>on[k]);
    // Anchor the footprint axis to a FIXED usage reference (slider max: 120
    // prompts/day for enterprise, 100% of plan capacity for subscriptions) so
    // the lines visibly climb as you slide usage up, instead of the axis
    // rescaling and the line staying put.
    const PPD_REF = isSub() ? maxPpdSub() : 120;
    const refE = PPD_REF*Math.max(...am.steps.map(s=>s[3]));
    const ciRef = window.MMURR_ENV ? MMURR_ENV.ci(am.group) : R.grid;
    const refByK = { energy:refE, co2:refE/1000*R.pue*ciRef*1000, water:refE/1000*R.wue*1000 };
    const maxFp = Math.max(1, ...shown.map(k=>refByK[k])) * 1.1;
    const yF = v => clampY(H-PB - (v/maxFp)*(H-PT-PB));
    const path = (arr,cls,yfn) => { let d=''; PTS.forEach((tt,i)=> d+=(i?'L':'M')+x(tt)+' '+yfn(arr[i])); svg.appendChild(el('path',{class:cls,d})); };
    if(on.energy) path(series.energy,'ser-energy',yF);
    if(on.co2)    path(series.co2,'ser-co2',yF);
    if(on.water)  path(series.water,'ser-water',yF);

    // raw-API cost line + break-even (the headline business view: where metering
    // overtakes the flat licence)
    if(on.api){
      path(apiSeries,'ser-api',yC);
      for(let i=1;i<apiSeries.length;i++){
        const l0=licSeries[i-1], l1=licSeries[i];
        if(l0==null || l1==null) continue;
        if((apiSeries[i-1]-l0)*(apiSeries[i]-l1)<0){ const xx=x(PTS[i]);
          svg.appendChild(el('line',{class:'lab-be',x1:xx,x2:xx,y1:PT,y2:H-PB}));
          svg.appendChild(txt('lab-belab',xx+4,PT+10,null,'break-even')); break; }
      }
    }

    // licence fee line — flat for enterprise; subscriptions start at launch and
    // step where the fee changed (the fee history in factors.js)
    { let d='';
      PTS.forEach((tt,i)=>{ const v=licSeries[i]; if(v==null) return; d += (d?'L':'M')+x(tt)+' '+yC(v); });
      if(d) svg.appendChild(el('path',{class:'ser-lic',d}));
    }

    // model-transition markers on the licence line
    // Labels go above the line, else below, else are skipped (the marker keeps
    // its tooltip). Widths are estimated from the text so close releases such
    // as GPT-5.4 / 5.5 / 5.6 don't print over each other.
    const rowEdge = [-1e9, -1e9];          // right edge of the last label, above / below
    markers.forEach(m=>{
      const tt = addDays(D(m[0]), t.lagDays);
      if(tt<t0 || tt>T1) return;
      const licHere = licAt(tt);
      if(licHere==null) return;            // before the subscription launched
      const xx=x(tt), yy=yC(licHere), g=el('g',{}); g.style.cursor='pointer';
      g.appendChild(el('circle',{class:'lab-mk',cx:xx,cy:yy,r:5}));
      const half = (m[1].length*(W<560?6.4:5.8) + 10)/2;
      const lx = Math.min(W-PR-half, Math.max(PL+half, xx));   // keep labels inside the plot
      const row = rowEdge.findIndex(edge => lx - half > edge);
      if(row >= 0){
        rowEdge[row] = lx + half;
        g.appendChild(txt('lab-mklab',lx,row?yy+19:yy-11,'middle',m[1]));
      }
      const reach = fmtMonth(tt);
      g.addEventListener('mouseenter',()=>{
        const mixTxt = stepLocked(m)
          ? `$${m[2]}/1M — historical point, 50/50 only`
          : `$${priceOf(m).toFixed(2)}/1M at ${Math.round(mix()*100)}/${Math.round((1-mix())*100)} mix`;
        tip.innerHTML = `<b>${isSub()?'Model under the plan':'Copilot backend'}: ${m[1]}</b><br>reaches this licence ≈ ${reach}<br>${m[3]} Wh / prompt · ${mixTxt}`;
        tip.style.left = xx/W*100+'%'; tip.style.top = yy/H*100+'%'; tip.style.opacity=1;
      });
      g.addEventListener('mouseleave',()=>tip.style.opacity=0);
      svg.appendChild(g);
    });

    // moving cursor line, driven by the hover handler
    const cursor = el('line',{class:'lab-cursor',x1:PL,x2:PL,y1:PT,y2:H-PB,opacity:0});
    svg.appendChild(cursor);

    // readouts — values at the chart end (the current month), using the latest
    // dated price step; labelled so the vintage is visible
    document.getElementById('lab-refnote').innerHTML =
      `Values below are for <b>${fmtMonth(T1)}</b>, using the latest dated price for each model.`;
    const disc = (!isSub() && type==='list') ? seatDiscount(licences) : 0;
    const fpNow = footprint(mdlAt(T1)[3], R);
    const apiNow = apiSeries[apiSeries.length-1];
    const rateNow = priceOf(mdlAt(T1))*fxCur();
    const beUsers = (licences>0 && rateNow>0) ? lic/(30*tokPerPrompt/1e6*rateNow*licences) : 0;
    const beTxt = beUsers>0
      ? `${beUsers.toFixed(1)} prompts/day` + (isSub()? ` ≈ ${(beUsers/maxPpdSub()*100).toFixed(1)}% of plan` : '')
      : '—';
    document.getElementById('lab-r-lic').textContent  = R.sym+Math.round(lic).toLocaleString();
    document.getElementById('lab-r-api').textContent  = on.api ? R.sym+Math.round(apiNow).toLocaleString() : 'toggle on';
    document.getElementById('lab-r-be').textContent   = on.api ? beTxt : 'toggle on';
    const modeChip = window.MMURR_MODE_CHIP ? MMURR_MODE_CHIP(t.pricing_mode) : '';
    // usd_fx subscriptions display as a BAND (trailing-12-month ECB FX × VAT),
    // not a point (§0.3); everything else stays a point price.
    const band = (isSub() && t.pricing_mode==='usd_fx' && override<=0) ? feeBand(t) : null;
    const seatTxt = (band && Math.abs(band[1]-band[0])>0.005)
      ? `${R.sym}${band[0].toFixed(2)}–${R.sym}${band[1].toFixed(2)}`
      : `${R.sym}${price.toFixed(2)}`;
    document.getElementById('lab-r-seat').innerHTML =
      seatTxt + (disc>0?` (−${Math.round(disc*100)}%)`:'') + (modeChip?' '+modeChip:'');
    document.getElementById('lab-r-model').textContent = stepAt(markers,T1)[1];
    document.getElementById('lab-r-fp').textContent = `${fpNow.energy.toFixed(1)} Wh · ${fpNow.co2.toFixed(1)} g · ${fpNow.water.toFixed(1)} mL`;

    // disclosure
    let note;
    if(override>0){
      note = `Licence price fixed at your <b>${R.sym}${override.toFixed(2)}</b> override.`;
    } else if(isSub()){
      const fees = feeSeries(t);
      const bandD = t.pricing_mode==='usd_fx' ? feeBand(t) : null;
      const feeTxt = feeIsLocal(t)
        ? `<b>${R.sym}${price.toFixed(2)}</b>/mo, the vendor's own ${R.label} list price`
        : bandD
        ? `<b>$${usdAt(t.usd,T1)} USD billed worldwide → ${R.sym}${bandD[0].toFixed(2)}–${R.sym}${bandD[1].toFixed(2)}</b>/mo `+
          `(ECB monthly FX over the trailing 12 months${subVat(MMURR_REGION.get())>1?' × '+subVat(MMURR_REGION.get()).toFixed(2)+' VAT':''}, so a band rather than a point; currently ${R.sym}${price.toFixed(2)})`
        : `<b>$${usdAt(t.usd,T1)} USD × ${fxCur()} FX → ${R.sym}${price.toFixed(2)}</b>/mo (billed USD worldwide)`;
      note = `Fee = ${feeTxt}`+
             (fees.length>1 ? `. The fee has changed over time; the steps are plotted on the line. ` : `. `)+
             `<b>100% usage</b> = exhausting the plan's estimated <b>${t.windowMTok}M tokens per ${SW.windowHours}-hour window</b>, `+
             `restarting after a ${SW.gapHours}-hour gap → ${windowsPerDay} maxed windows/day ≈ <b>${Math.round(t.windowMTok*windowsPerDay*30).toLocaleString()}M tokens/mo</b>. `+
             `The per-window allowance is an <b>editable assumption</b>: vendors publish no exact token limits, and rolling or weekly caps can bind before the window maths does. `+
             `You are at <b>${usagePct}%</b> ≈ ${Math.round(promptsDay()).toLocaleString()} prompts/day.`;
    } else if(type==='list'){
      note = `Licence = ${R.sym}${(MMURR_DATA.seat.list[MMURR_REGION.get()]??MMURR_DATA.seat.list.UK).toFixed(2)} list − <b>${Math.round(disc*100)}%</b> expected EA discount at ${licences.toLocaleString()} licences.`;
    } else {
      note = `Licence = ${R.sym}${price.toFixed(2)} regional list for this SKU.`;
    }
    if(!isSub() && type==='business' && licences>MMURR_DATA.seat.businessCap)
      note += ` <b style="color:var(--hot)">Business SKU is capped at ${MMURR_DATA.seat.businessCap} employees</b>, so this licence count can't use it and is priced on the E-series.`;
    if(on.api){
      const usageTxt = isSub() ? `${usagePct}% usage` : `${ppd} prompts/user/day`;
      const verdict = apiNow<lic ? `the metered API is <b>cheaper</b> than the licence at ${usageTxt}`
                                 : `the flat licence <b>wins</b> at ${usageTxt}`;
      note += ` At your usage, ${verdict}; break-even ≈ <b>${beTxt}</b>. The shaded bands mark where each side wins. `+
              (isSub()
                ? `A subscription also buys the apps, projects and priority access. The API line prices tokens only, so this isn't strictly like-for-like.`
                : `A Copilot licence also buys Graph grounding, security and the in-app features. The API line prices tokens only, so this isn't strictly like-for-like.`);
    } else {
      note += isSub()
        ? ` Markers are the plan's model line stepping underneath; the fee stays flat. Toggle <b>Same workload on raw API</b> to see what your usage would cost metered.`
        : ` Markers are the Copilot backend swapping underneath; the line stays flat. Toggle <b>Same workload on raw API</b> to find where metering overtakes the licence.`;
    }
    note += ` Footprint follows <b>${am.group} ${am.label}</b>` +
            (am.assumedWh?` <span class="vflag" title="This vendor publishes no per-query energy — its Wh values are labelled assumptions.">(Wh assumed)</span>`:'') +
            `; one standardised text prompt (reasoning/image/video are far higher).`;
    const ref = window.MMURR_API_PRICES;
    if(ref && ref.models && ref.models[mainModel])
      note += ` Current API $/token referenced from the LiteLLM registry, fetched ${ref.fetched}.`;
    note += ` All figures sourced below.`;
    document.getElementById('lab-disc').innerHTML = note;

    ctx = { R, mdlAt, lic, licAt, cursor, t0, x };   // stash for the hover handler
    if(window.renderEnvStrip) renderEnvStrip();      // per-prompt impact strip follows the selection
  }

  // --- interactive hover: vertical cursor + on-page caption ----------------
  const hoverEl = document.getElementById('lab-hover');
  function onHover(clientX){
    if(!ctx) return;
    const rect = svg.getBoundingClientRect();
    let px = (clientX-rect.left)/rect.width*W;
    px = Math.max(PL, Math.min(W-PR, px));
    const t = ctx.t0 + (px-PL)/(W-PL-PR)*(T1-ctx.t0);
    ctx.cursor.setAttribute('x1',px); ctx.cursor.setAttribute('x2',px); ctx.cursor.setAttribute('opacity',1);
    const R = ctx.R;
    const api = licences*promptsDay()*30*tokPerPrompt/1e6*priceOf(ctx.mdlAt(t))*fxAt(MMURR_REGION.get(), ymOf(t));
    const fp  = footprint(ctx.mdlAt(t)[3], R);
    const licHere = ctx.licAt(t);
    let s = `<b>${fmtMonth(t)}</b> · Licence ${licHere==null ? 'not launched' : R.sym+Math.round(licHere).toLocaleString()}`;
    if(on.api)    s += ` · API ${R.sym}${Math.round(api).toLocaleString()}`;
    if(on.energy) s += ` · ${fp.energy.toFixed(1)} Wh`;
    if(on.co2)    s += ` · ${fp.co2.toFixed(1)} g CO₂e`;
    if(on.water)  s += ` · ${fp.water.toFixed(1)} mL`;
    s += ` · ${isSub()?'model':'backend'} ${ctx.mdlAt(t)[1]}`;
    hoverEl.innerHTML = s;
  }
  svg.addEventListener('mousemove', e=>onHover(e.clientX));
  svg.addEventListener('mouseleave', ()=>{ if(ctx) ctx.cursor.setAttribute('opacity',0);
    hoverEl.textContent='Hover over or tap the chart to read the values at any month.'; });

  // --- bindings ------------------------------------------------------------
  const onNum = (id, set) => document.getElementById(id).addEventListener('input', e=>{ set(parseFloat(e.target.value)||0); draw(); });
  document.getElementById('lab-type').addEventListener('change', e=>{
    type = e.target.value;
    // model no longer accessible under this licence → jump to its default line
    if(!LT[type].models.includes(mainModel)) mainModel = LT[type].lineage;
    buildModelSelect();     // refresh greyed-out options for the new licence
    syncSlider(); draw();
  });
  onNum('lab-seats', v=>licences=v);
  onNum('lab-override', v=>override=v);
  document.getElementById('lab-model').addEventListener('change', e=>{ mainModel=e.target.value; draw(); });
  document.getElementById('lab-ppd').addEventListener('input', e=>{
    const v = +e.target.value;
    if(isSub()) usagePct=v; else ppd=v;
    syncSlider(); draw();
  });
  document.getElementById('lab-toggles').addEventListener('click', e=>{
    const c=e.target.closest('.lab-chip'); if(!c) return;
    const k=c.dataset.t, v=c.getAttribute('aria-pressed')!=='true';
    c.setAttribute('aria-pressed',v); on[k]=v;
    const lg=document.getElementById('lab-lg-'+k); if(lg) lg.hidden=!v;
    draw();
  });
  MMURR_REGION.onChange(()=>{ buildModelSelect(); draw(); });   // re-price + relabel on region switch
  if(window.MMURR_MIX) MMURR_MIX.onChange(draw);                // traffic-mix slider re-blends the API line (v2 §2)
  if(window.MMURR_ENV) MMURR_ENV.onChange(draw);                // served-from / T&D move the carbon overlays (v2 §3–§4)

  // expose state for later-phase overlays
  window.__lab = { get:()=>({type,licences,override,mainModel,promptsDay:promptsDay()}), footprint, draw };

  let lastW = 0;
  if(window.ResizeObserver) new ResizeObserver(() => {
    const w = svg.parentNode.clientWidth; if(w!==lastW){ lastW=w; draw(); }
  }).observe(svg.parentNode);

  buildTypeSelect(); buildModelSelect(); syncSlider(); draw();

  // ponytail: coherence self-checks (local only). One gridFactor, one PUE
  // basis, and — per v2 §2.5 — energy/water strictly mix-independent.
  if(['localhost','127.0.0.1',''].includes(location.hostname)){
    const R = MMURR_DATA.regions.UK;
    console.assert(R.pue === 1.0, 'UK region PUE must be all-in 1.0');
    console.assert(windowsPerDay === 4, '5h window + 1h gap → 4 maxed windows/day');
    console.assert(Math.abs(gridFactor('UK',true) - (R.grid + MMURR_TD_ADDER.UK)) < 1e-12, 'gridFactor applies the UK T&D adder');
    console.assert(gridFactor('US',true) === MMURR_DATA.regions.US.grid, 'no unsourced T&D adder is ever applied');
    // energy/water must NOT react to the traffic-mix slider (per-prompt basis)
    const fp = footprint(0.31, R);
    console.assert(fp.energy === promptsDay()*0.31, 'energy is mix-independent');
    console.assert(fp.water === promptsDay()*0.31/1000*R.wue*1000, 'water is mix-independent');
    // mix maths: a locked step ignores s; an io step re-blends
    console.assert(stepPrice(['2026-01','x',9,0.3], 0.7) === 9, 'mix-locked step holds its 50/50 blend');
    console.assert(Math.abs(stepPrice(['2026-01','x',9,0.3,[3,15]], 0.5) - 9) < 1e-12, 'io step blends to stored value at 50/50');
    console.assert(LT.claudePro.usd[0][1] === 20, 'Claude Pro USD fee anchor $20');
    console.assert(LT.geminiPro.local.UK[0][1] === 18.99, 'Google AI Pro UK local list £18.99');
  }
})();
