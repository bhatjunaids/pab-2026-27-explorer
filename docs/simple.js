/* The decision pages: Summary (one state), Compare states, Full details.
   Uses the data and helpers in app.js and the definitions in focus.js.
   Every figure and every sentence is computed from data.json. */
"use strict";

/* ---------------- focus-area numbers ---------------- */
const inArea = (a, i) => (a.codes || []).includes(i.code) || !!(a.pick && a.pick(i));
function deriveFocus() {
  for (const i of D.items) {
    const hit = FOCUS.filter(a => inArea(a, i));
    if (hit.length > 1) throw new Error(`focus.js: ${i.code} is in both "${hit[0].name}" and "${hit[1].name}"`);
    i.focus = hit.length ? hit[0].id : null;
  }
}
const pctGood = v => v == null ? "" : v >= .85 ? "good" : v >= .6 ? "mid" : "low";
function headSpend(st, ly) {                       // last year's approval and spending for a budget head
  if (!ly) return null;
  let a, e;
  if (ly.subs === "TE") { const g = D.summary[st].glance.find(x => x.name === "Teacher Education"); a = g.appr_r; e = g.exp_r; }
  else { const r = D.summary[st].sub_2526.filter(x => ly.subs.includes(x.name)); a = sum(r, x => x.appr_total); e = sum(r, x => x.exp_total); }
  return a > 0 ? {a, e, v: e / a} : null;
}
function headNow(st, ly) {                         // this year's approval for the same head
  if (ly.subs === "TE") return D.summary[st].plan_vs_rec.find(x => x.name === "Teacher Education").r_r;
  return sum(D.summary[st].sub_2627.filter(x => ly.subs.includes(x.name)), x => x.r_total);
}
function area(st, a) {
  const items = D.byState[st].filter(i => i.focus === a.id && (i.pa > 0 || i.ra > 0)).sort((x, y) => Math.max(y.ra, y.pa) - Math.max(x.ra, x.pa));
  const pa = sum(items, x => x.pa), ra = sum(items, x => x.ra);
  return {a, items, pa, ra, got: pa ? ra / pa : null, ly: headSpend(st, a.lastYear)};
}
const focusTotal = st => { const it = D.byState[st].filter(i => i.focus); return {pa: sum(it, x => x.pa), ra: sum(it, x => x.ra)}; };
const spill = st => D.spill[st].items.filter(i => i.scheme === "T" || (i.scheme === "E" && ["ICT and Digital Initiatives", "Early Childhood Care and Education (ECCE)", "Monitoring Information System (MIS)"].includes(i.sub)));
const indv = (id, st) => { const x = D.minutes.indicators.find(i => i.id === id); return x && x.values[st]; };
const money = v => cr(v, v / 100 >= 100 ? 0 : 1);
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const src = (st, p) => `<span class="pg">${esc(sname(st))} PDF, p.${p}</span>`;
const lev = v => `<span class="lev ${pctGood(v)}">${pct(v, 0)}</span>`;

/* ---------------- what needs attention ---------------- */
function attention(st) {
  const out = [], N = sname(st);
  const when = new Date(D.states[st].date).toLocaleDateString("en-IN", {day: "numeric", month: "long", year: "numeric"});

  // 1. money that cannot arrive yet
  const sna = D.minutes.governance.find(g => g.id === "sna").states[st];
  if (sna && sna.status !== "yes") out.push({t: "Central money may be held up", lvl: "low",
    f: `${N} had not opened its SNA-SPARSH account when the board met on ${when}. All 2026-27 central money comes only through it.`,
    d: "Check whether the account is open now. If it is not, this comes before everything else.", s: src(st, sna.page)});

  // 2. heads that were badly underspent last year
  const heads = [...new Set(FOCUS.map(a => a.lastYear).filter(Boolean))].map(h => ({h, ly: headSpend(st, h), now: headNow(st, h)}))
    .filter(x => x.ly && x.ly.v < .6 && x.now >= 100).sort((a, b) => b.now - a.now);
  if (heads.length) {
    const x = heads[0], more = heads.slice(1);
    out.push({t: `${x.h.label.split(" (")[0]}: only ${pct(x.ly.v, 0)} of last year's money was spent`, lvl: "low",
      f: `${money(x.ly.e)} of ${money(x.ly.a)} was spent in 2025-26. This year ${money(x.now)} is approved.` +
        (more.length ? ` Also low: ${list(more.map(m => `${esc(m.h.label)} ${pct(m.ly.v, 0)}`))}.` : ""),
      d: "Fix dates for orders, training and payments now, and review spending every month."});
  }

  // 3. learning-material rate below other states
  const rateOf = s => D.byState[s].find(i => RATES[0].codes.includes(i.code) && i.rq > 0);
  const me = rateOf(st), peers = ALL.filter(s => s !== st && rateOf(s)).map(s => [s, rateOf(s).ru * 1e5]);
  const top = Math.max(...peers.map(p => p[1]));
  if (me && me.ru * 1e5 < top * .6) {
    const mine = me.ru * 1e5, gap = me.rq * (top - mine) / 1e5;
    out.push({t: `${N} gets ${rupees(mine)} per child for FLN material; ${peers.filter(p => p[1] === top).length} other ${peers.filter(p => p[1] === top).length > 1 ? "states get" : "state gets"} ${rupees(top)}`, lvl: "mid",
      f: `${list(peers.filter(p => p[1] === top).map(p => sname(p[0])))} ${peers.filter(p => p[1] === top).length > 1 ? "were" : "was"} approved at ${rupees(top)}. ${N} itself asked for ${rupees(me.pu * 1e5)}. At ${rupees(top)} it would be ${money(gap)} more.`,
      d: "Decide whether to ask for a higher rate in the next plan.", s: src(st, me.pg)});
  }

  // 4. what was cut
  const cuts = D.byState[st].filter(i => i.focus && i.cut > 1).sort((a, b) => b.cut - a.cut);
  const cutSum = sum(cuts, x => x.cut), zero = cuts.filter(i => i.ra === 0);
  if (cutSum >= 100) out.push({t: `${money(cutSum)} was cut from our focus areas`, lvl: cutSum / focusTotal(st).pa > .1 ? "low" : "mid",
    f: `Biggest: ${list(cuts.slice(0, 3).map(i => `${esc(itemName(i))} <span class="nw">(−${money(i.cut)})</span>`))}.` + (zero.length ? ` ${zero.length} ${zero.length > 1 ? "items" : "item"} got nothing.` : ""),
    d: "Read the board's reasons below, then decide what to ask for again."});

  // 5. unfinished work from earlier years
  const sp = spill(st), spv = sum(sp, x => x.spillover);
  if (spv >= 1000) {
    const g = Object.entries(groupBy(sp, i => i.scheme === "T" ? "DIETs and SCERT" : i.sub.startsWith("ICT") ? "smart classes and ICT" : i.sub.startsWith("Early") ? "Balvatika" : "monitoring"))
      .map(([k, v]) => [k, sum(v, x => x.spillover)]).filter(x => x[1] >= 10).sort((a, b) => b[1] - a[1]);
    out.push({t: `${money(spv)} of older work in our areas is unfinished`, lvl: "mid",
      f: `Approved in earlier years but not yet completed: ${list(g.map(([k, v]) => `${k} ${money(v)}`))}.`,
      d: "Finish or cancel these first. Money tied up here weakens the case for new work."});
  }

  // 6. DIET vacancies
  const v = indv("vac_diet", st);
  if (v && v.v >= 25) out.push({t: `${Math.round(v.v)}% of DIET teaching posts are vacant`, lvl: v.v >= 50 ? "low" : "mid",
    f: `${v.prev != null ? `It was ${Math.round(v.prev)}% the year before. ` : ""}DIETs have fewer people to run training and mentoring.`,
    d: "Plan DIET-led work around the staff actually in place.", s: src(st, v.page)});
  return out;
}
const NAMES = {C2814: "DIET teaching salaries", C1033: "DIET support-staff salaries", C439: "new smart classes", C442: "ICT labs, smallest schools", C443: "ICT labs, small schools", C1015: "DIET repairs",
  C6779: "FLN teacher training", C3847: "Jaadui Pitara kits", C4512: "workbooks for classes 6–8", C478: "cluster coordinators", C463: "block resource persons", C462: "resource persons for children with special needs",
  C396: "report cards (HPC)", C6274: "periodic assessment (PAT)", C6275: "value-education workbooks", C6777: "FLN learning material", C6800: "FLN learning material", C6778: "teacher handbooks",
  C6040: "Balvatika, existing sections", C6039: "Balvatika, new sections", C6041: "Balvatika furniture", C6042: "Balvatika wall art (BALA)", C6043: "Balvatika play material", C6052: "independent FLN assessment",
  C7280: "Aakalan assessment platform", C403: "remedial teaching, classes 6–8", C449: "smart-class running costs", C447: "ICT lab running costs", C444: "ICT labs, larger schools", C441: "extra ICT labs, largest schools", C345: "textbooks, classes 6–8", C342: "textbooks, classes 3–5", C339: "textbooks, classes 1–2",
  C6156: "library grant, schools with classes 1–8", C6417: "library grant, primary schools", C427: "library grant, primary schools", C426: "library grant, upper-primary schools", C6418: "library grant, upper-primary schools",
  C7074: "DIET teaching salaries", C1031: "CTE teaching salaries", C1023: "DIET programmes", C1024: "DIET research projects", C1025: "SCERT programmes", C1026: "SCERT research", C1043: "DIET annual grant", C1044: "SCERT annual grant",
  C415: "training, government teachers of classes 6–8", C3532: "training, government teachers of classes 6–8", C416: "training, aided-school teachers of classes 6–8", C6996: "training for school heads",
  C468: "BRC contingency grant", C467: "BRC meetings and travel", C477: "CRC contingency grant", C476: "CRC meetings and travel", C475: "CRC learning material", C474: "CRC maintenance",
  C744: "UDISE+ data", C6403: "Vidya Samiksha Kendra", C3528: "child tracking system", C3682: "career-counselling resource persons",
  C460: "BRC data entry operators", C461: "BRC MIS coordinators", C459: "BRC accountants", C6049: "district FLN project units", C6050: "state FLN project unit"};
const itemName = i => NAMES[i.code] || i.sa;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* =====================================================================
   SUMMARY — one state on one page
   ===================================================================== */
R.home = () => {
  const fromUrl = (location.hash.split("/")[1] || "");
  if (ALL.includes(fromUrl)) S.home = fromUrl;
  if (!ALL.includes(S.home)) { try { S.home = localStorage.getItem("pab.home"); } catch (_) {} }
  if (!ALL.includes(S.home)) S.home = ALL.includes("UP") ? "UP" : ALL[0];
  const st = S.home, N = sname(st), F = D.minutes.fin[st], ft = focusTotal(st), fresh = D.fresh[st];
  const areas = FOCUS.map(a => area(st, a)).filter(x => x.pa > 0 || x.ra > 0).sort((x, y) => y.ra - x.ra);
  const maxA = Math.max(...areas.map(x => Math.max(x.pa, x.ra)));
  const att = attention(st);

  const rows = areas.map(x => {
    const open = S.open === x.a.id;
    return `<div class="fa ${open ? "open" : ""}"><button type="button" class="fa-h" data-open="${x.a.id}" aria-expanded="${open}">
      <span class="fa-n"><b>${esc(x.a.name)}</b><small>${esc(x.a.what)}</small></span>
      <span class="fa-b"><i class="ask" style="width:${(x.pa / maxA * 100).toFixed(2)}%"></i><i class="got" style="width:${(x.ra / maxA * 100).toFixed(2)}%"></i></span>
      <span class="fa-v"><b>${money(x.ra)}</b><small>${x.got != null && x.got < .995 ? `asked ${money(x.pa)}` : "as asked"}</small></span>
      <span class="fa-l">${x.ly ? `${lev(x.ly.v)}<small>spent last year</small>` : "<small>no last-year figure</small>"}</span>
      <span class="chev" aria-hidden="true">${open ? "−" : "+"}</span></button>
      ${open ? `<div class="fa-d">${x.ly ? `<p class="sub">Last year: ${money(x.ly.e)} spent of ${money(x.ly.a)} approved, for the whole budget head “${esc(x.a.lastYear.label)}”. Spending is not published for smaller parts.</p>` : `<p class="sub">Last year's spending is not published separately for these items.</p>`}
        <div class="tw"><table><thead><tr><th>Item</th><th class="n">Asked</th><th class="n">Approved</th><th class="n">Number × rate</th><th>What the board said</th></tr></thead><tbody>
        ${x.items.map(i => `<tr><td><b>${esc(cap(itemName(i)))}</b>${NAMES[i.code] ? `<div class="sub">${esc(i.sa)}</div>` : ""}</td><td class="n">${cr(i.pa)}</td><td class="n"><b>${cr(i.ra)}</b>${i.cut > 1 ? `<div class="neg">−${cr(i.cut)}</div>` : ""}</td>
        <td class="n">${i.rq ? `${inr(i.rq)} × ${rupees(i.ru * 1e5)}` : "—"}</td><td class="rem">${esc(i.rem)} ${pageRef(st, i.pg)}</td></tr>`).join("")}</tbody></table></div></div>` : ""}</div>`;
  }).join("");

  const maj = D.summary[st].major_2627.filter(r => r.name !== "TOTAL" && r.r_total > 0).sort((a, b) => b.r_total - a.r_total);
  const mMax = maj[0].r_total;
  const majRows = maj.map(r => {
    const ours = sum(D.byState[st].filter(i => i.maj === r.name && i.focus), x => x.ra);
    return `<div class="mj"><span>${esc(PLAIN[r.name] || r.name)}</span><span class="mj-b"><i class="all" style="width:${(r.r_total / mMax * 100).toFixed(2)}%"></i>${ours > 1 ? `<i class="got" style="width:${(ours / mMax * 100).toFixed(2)}%"></i>` : ""}</span><b>${money(r.r_total)}</b><small>${ours > 1 ? `ours ${money(ours)}` : ""}</small></div>`;
  }).join("");

  return `<div class="statebar" role="group" aria-label="Choose a state">${ALL.map(s => `<button type="button" data-home="${s}" class="${s === st ? "on" : ""}" aria-pressed="${s === st}">${esc(sname(s))}</button>`).join("")}</div>
  <h1 class="big">${esc(N)} has ${money(fresh)} of new money for 2026-27. <mark>${money(ft.ra)} of it is in our focus areas.</mark></h1>
  <div class="tiles">
    <div><span>New money approved</span><b>${money(fresh)}</b><small>The State asked for ${money(D.proposed[st])}; ${pct((D.proposed[st] - fresh) / D.proposed[st], 0)} was cut</small></div>
    <div class="ours"><span>In our focus areas</span><b>${money(ft.ra)}</b><small>${pct(ft.ra / fresh, 0)} of new money. Asked for ${money(ft.pa)}; ${pct((ft.pa - ft.ra) / ft.pa, 0)} was cut</small></div>
    <div><span>Unfinished work from earlier years</span><b>${money(F.total.spill)}</b><small>Added to new money, the total budget is ${money(F.total.total)}</small></div>
  </div>
  ${st === "MH" ? `<p class="note">Maharashtra's approval is interim. The board said another meeting will follow once Samagra Shiksha 3.0 is approved.</p>` : ""}

  <h2 class="sec">What needs attention</h2>
  <div class="att">${att.map(c => `<div class="att-c ${c.lvl}"><h3>${c.t}</h3><p>${c.f} ${c.s || ""}</p><p class="do"><b>Suggested step</b>${c.d}</p></div>`).join("") || `<p class="muted">Nothing crossed the warning limits for this state.</p>`}</div>

  <h2 class="sec">Our focus areas</h2>
  <p class="key"><span><i class="k got"></i>Approved</span><span><i class="k ask"></i>Asked for but cut</span><span>Last year's spending: <span class="lev good">85%+</span> <span class="lev mid">60–84%</span> <span class="lev low">under 60%</span></span></p>
  <div class="fas">${rows}</div>
  <p class="sub">Press any row to see the items inside it and the board's reasons.</p>

  <h2 class="sec">Where all the new money goes</h2>
  <p class="key"><span><i class="k got"></i>Our focus areas</span><span><i class="k all"></i>Everything else</span></p>
  <div class="mjs">${majRows}</div>
  <p class="foot">₹1 crore = ₹100 lakh. Figures are from the board's minutes of ${new Date(D.states[st].date).toLocaleDateString("en-IN", {day: "numeric", month: "long", year: "numeric"})} and match every total printed there. Last year's spending is what had been recorded when the minutes were prepared, so later payments are not included. The suggested steps are prompts for discussion, not decisions of the board. <a href="#more">See full details</a></p>`;
};

/* =====================================================================
   COMPARE STATES — focus areas side by side
   ===================================================================== */
R.states = () => {
  const m = S.stM || "ra";
  const data = FOCUS.map(a => ({a, v: Object.fromEntries(ST.map(s => [s, area(s, a)]))}))
    .sort((x, y) => sum(ST, s => y.v[s].ra) - sum(ST, s => x.v[s].ra));
  const val = (x, s) => { const z = x.v[s]; return m === "ra" ? (z.pa || z.ra ? z.ra : null) : m === "share" ? (z.pa || z.ra ? z.ra / D.fresh[s] : null) : m === "got" ? z.got : z.ly && z.ly.v; };
  const tot = s => { const f = focusTotal(s); return m === "ra" ? f.ra : m === "share" ? f.ra / D.fresh[s] : m === "got" ? f.ra / f.pa : null; };
  const fmt = v => v == null ? '<span class="muted">—</span>' : m === "ra" ? money(v) : m === "share" ? pct(v) : lev(v);
  const cell = v => `<td class="n">${fmt(v)}</td>`;
  const title = {ra: "How much each state got for our focus areas", share: "How much of its new money each state puts into our focus areas", got: "How much of what each state asked for was approved", ly: "How much of last year's money each state spent"}[m];
  const note = {ra: "₹ crore approved for 2026-27. Bigger states naturally get more, so also look at the share.", share: "Share of each state's new money. This is the fairest way to compare big and small states.",
    got: "100% means the board approved everything the State asked for.", ly: "2025-26 spending as a share of approval, for the budget head each area sits under. Heads are wider than the areas, so the three FLN and Balvatika rows share one figure."}[m];
  const rate = RATES.map(r => {
    const v = ST.map(s => D.byState[s].find(i => r.codes.includes(i.code) && i.rq > 0));
    const n = v.filter(Boolean).map(i => Math.round(i.ru * 1e5)), hi = Math.max(...n), lo = Math.min(...n);
    return `<tr><td><b>${esc(r.name)}</b><div class="sub">${esc(r.unit)}</div></td>${v.map((i, k) => { if (!i) return '<td class="n muted">—</td>'; const x = Math.round(i.ru * 1e5); return `<td class="n" data-tip="${esc(`<b>${esc(sname(ST[k]))}</b><br>${esc(i.rem)}`)}">${rupees(x)}${!r.loose && hi > lo && x === lo ? '<div class="tag">lowest</div>' : !r.loose && hi > lo && x === hi ? '<div class="tag hi">highest</div>' : ""}</td>`; }).join("")}</tr>`;
  }).join("");
  const head = ST.map(s => `<th class="n"><a href="#home/${s}">${esc(sname(s))}</a></th>`).join("");
  return `<h1 class="big">${title}</h1>
  <div class="controls">${seg("stM", [["ra", "₹ crore"], ["share", "Share of new money"], ["got", "Approved vs asked"], ["ly", "Spent last year"]], m)}</div>
  <p class="lede">${note}</p>
  <div class="tw cmpt"><table><thead><tr><th>Focus area</th>${head}</tr></thead><tbody>
  ${data.map(x => `<tr><td><b>${esc(x.a.name)}</b></td>${ST.map(s => cell(val(x, s))).join("")}</tr>`).join("")}
  ${m === "ly" ? "" : `<tr class="total"><td>All our focus areas</td>${ST.map(s => cell(tot(s))).join("")}</tr>`}</tbody></table></div>
  <p class="sub">— means the State did not ask for it${m === "ly" ? ", or no separate figure is published" : ""}. Smart classes and ICT covers schools up to class 8 only; some states fund theirs through secondary schools.</p>
  <h2 class="sec">What each state is paid per unit</h2>
  <p class="lede">The approved rate for the same kind of purchase. A low rate can be a reason to ask for more next year. What the rate covers can differ, so point at a figure to read the board's note.</p>
  <div class="tw cmpt"><table><thead><tr><th>Item</th>${head}</tr></thead><tbody>${rate}</tbody></table></div>`;
};

/* =====================================================================
   FULL DETAILS — doorway to the in-depth pages
   ===================================================================== */
const DETAIL = [
  ["appraisal", "What was cut", "Every item the board reduced or rejected, with its reason"],
  ["utilisation", "Last year's spending", "2025-26 approval and spending for every budget head"],
  ["spill", "Unfinished work", "Earlier works still open: approved, completed, cancelled, left"],
  ["works", "Schools and districts", "Which schools and districts get new buildings and equipment"],
  ["mix", "Full budget", "Open any budget head down to its smallest item"],
  ["compare", "Any item, any state", "Number, rate and amount for one item across states"],
  ["context", "State indicators", "Enrolment, vacancies, facilities and the board's instructions"],
  ["overview", "Funding and totals", "Central and State share, opening balance, per-child figures"],
  ["checks", "Data checks and downloads", "How the figures were verified, errors found in the minutes, CSV files"],
];
R.more = () => `<h1 class="big">Full details</h1><p class="lede">Use these when you need the numbers behind the summary.</p>
  <div class="doors">${DETAIL.map(([k, t, d]) => `<a href="#${k}"><b>${t}</b><span>${d}</span></a>`).join("")}</div>`;

document.addEventListener("click", e => {
  const h = e.target.closest("[data-home]");
  if (h) { S.home = h.dataset.home; S.open = null; try { localStorage.setItem("pab.home", S.home); } catch (_) {} history.replaceState(null, "", "#home/" + S.home); render("home"); return; }
  const o = e.target.closest("[data-open]");
  if (o) { const id = o.dataset.open; S.open = S.open === id ? null : id; render("home"); const b = document.querySelector(`[data-open="${id}"]`); if (b) b.focus({preventScroll: true}); }
});
