{
const A = window.ATLAS;
const KOK = document.body.dataset.kok || "";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const koyu = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
const BOL = Object.fromEntries(A.bolgeler.map(b => [b.id, b]));
const renk = id => { const b = BOL[id]; return b ? (koyu() ? b.koyu : b.renk) : "#888"; };
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const ad = id => A.kisiler[id] ? `${A.kisiler[id].isim} (ö. ${A.kisiler[id].olum})` : id;
const sayfa = id => A.kisiler[id]?.ana ? `${KOK}kisi/${id}.html` : null;
const kaynakLink = k => { if (!k) return '<span class="soluk kucuk">genel bilgi</span>'; const s = A.kaynak[k]; return s ? `<a class="kucuk" href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])} ↗</a>` : ""; };

/* ---------- ANA AĞ ---------- */
const MERKEZ = {misir:[.06,.55],sam:[.17,.27],cezire:[.33,.1],medine:[.24,.74],mekke:[.33,.92],yemen:[.5,.93],kufe:[.42,.52],bagdat:[.48,.28],vasit:[.56,.5],basra:[.6,.74],rey:[.74,.3],horasan:[.87,.52],maveraunnehir:[.93,.16]};

function anaAg(kap) {
  const svg = kap.querySelector("svg"), panel = document.getElementById("panel");
  const dugumler = Object.entries(A.kisiler).map(([id, k]) => ({id, ...k}));
  const kenarlar = A.kenarlar.map(e => ({source: e.h, target: e.t, ...e}));
  const derece = {}; kenarlar.forEach(e => { derece[e.h] = (derece[e.h]||0)+1; derece[e.t] = (derece[e.t]||0)+1; });
  dugumler.forEach(d => { d.r = d.ana ? 17 : 4 + Math.min(6, (derece[d.id]||1) * 0.9); });
  let secili = null, odak = null, sim = null;
  const komsu = id => { const s = new Set([id]); A.kenarlar.forEach(e => { if (e.h===id) s.add(e.t); if (e.t===id) s.add(e.h); }); return s; };

  function ciz() {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H) return;
    const ince = W < 560;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const d3s = d3.select(svg); d3s.selectAll("*").remove();
    const defs = d3s.append("defs");
    defs.append("marker").attr("id","ok").attr("viewBox","0 0 10 10").attr("refX",9).attr("refY",5).attr("markerWidth",6).attr("markerHeight",6).attr("orient","auto-start-reverse")
      .append("path").attr("d","M0,0L10,5L0,10z").attr("fill", css("--murekkep-2"));
    const kok = d3s.append("g");
    const zoom = d3.zoom().scaleExtent([.5, 4]).on("zoom", ev => kok.attr("transform", ev.transform));
    d3s.call(zoom).on("dblclick.zoom", null);
    const pad = 46, cx = id => pad + MERKEZ[id][0]*(W-2*pad), cy = id => pad + MERKEZ[id][1]*(H-2*pad);
    const bg = kok.append("g");
    A.bolgeler.forEach(b => {
      bg.append("circle").attr("cx", cx(b.id)).attr("cy", cy(b.id)).attr("r", ince ? 34 : 58).attr("fill", renk(b.id)).attr("opacity", .08);
      bg.append("text").attr("class","bolge-yazi").attr("x", cx(b.id)).attr("y", cy(b.id) - (ince ? 38 : 62)).attr("text-anchor","middle").attr("fill", renk(b.id)).text(b.isim);
    });
    const ek = kok.append("g"), dk = kok.append("g"), yk = kok.append("g");
    const cizgiler = ek.selectAll("line").data(kenarlar).join("line")
      .attr("stroke", e => e.tur==="akran" ? css("--altin") : e.tur==="ihtilafli" ? css("--ihtilaf") : css("--murekkep-2"))
      .attr("stroke-dasharray", e => e.tur==="rivayet" ? null : "4 3")
      .attr("stroke-width", 1).attr("opacity", .35)
      .attr("marker-end", e => e.tur==="akran" ? null : "url(#ok)");
    const daireler = dk.selectAll("circle").data(dugumler).join("circle")
      .attr("r", d => ince ? d.r*.8 : d.r).attr("fill", d => renk(d.bolge))
      .attr("stroke", d => d.ana ? css("--altin") : css("--kart")).attr("stroke-width", d => d.ana ? 3 : 1.5)
      .style("cursor","pointer").attr("tabindex", 0).attr("role","button").attr("aria-label", d => d.isim)
      .on("click", (ev, d) => sec(d.id)).on("keydown", (ev, d) => { if (ev.key==="Enter") sec(d.id); })
      .on("mouseenter", (ev, d) => { odak = d.id; boya(); }).on("mouseleave", () => { odak = null; boya(); });
    daireler.append("title").text(d => ad(d.id));
    const yazilar = yk.selectAll("text").data(dugumler).join("text")
      .attr("class", d => "dugum-yazi" + (d.ana ? " ana" : "")).attr("text-anchor","middle")
      .attr("dy", d => -(d.r + 4)).text(d => d.isim);
    const SABIT = {"ebu-zura":["rey",-.5,-.45],"ebu-hatim":["rey",.5,.45],"ahmed":["bagdat",-.55,.1],"ibn-main":["bagdat",.55,.45],"ibnul-medini":["basra",0,0]};
    const rr = ince ? 34 : 58;
    dugumler.forEach(d => { const f = SABIT[d.id]; if (f) { d.fx = cx(f[0]) + f[1]*rr; d.fy = cy(f[0]) + f[2]*rr; } });
    dugumler.forEach(d => { if (d.x == null) { d.x = cx(d.bolge) + (Math.random()-.5)*40; d.y = cy(d.bolge) + (Math.random()-.5)*40; } });
    if (sim) sim.stop();
    sim = d3.forceSimulation(dugumler)
      .force("link", d3.forceLink(kenarlar).id(d => d.id).distance(e => e.tur==="akran" ? 70 : 90).strength(.008))
      .force("x", d3.forceX(d => cx(d.bolge)).strength(d => d.ana ? .12 : .22))
      .force("y", d3.forceY(d => cy(d.bolge)).strength(d => d.ana ? .12 : .22))
      .force("charge", d3.forceManyBody().strength(ince ? -40 : -90))
      .force("col", d3.forceCollide(d => d.r + (ince ? 9 : 18)))
      .on("tick", () => {
        dugumler.forEach(d => { d.x = Math.max(12, Math.min(W-12, d.x)); d.y = Math.max(16, Math.min(H-12, d.y)); });
        cizgiler.each(function(e){ const dx=e.target.x-e.source.x, dy=e.target.y-e.source.y, L=Math.hypot(dx,dy)||1, r=(ince?e.target.r*.8:e.target.r)+3;
          this.setAttribute("x1",e.source.x); this.setAttribute("y1",e.source.y); this.setAttribute("x2",e.target.x-dx/L*r); this.setAttribute("y2",e.target.y-dy/L*r); });
        daireler.attr("cx", d => d.x).attr("cy", d => d.y);
        yazilar.attr("x", d => d.x).attr("y", d => d.y);
      });
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { sim.stop(); for (let i=0;i<300;i++) sim.tick(); sim.on("tick")(); }
    function boya() {
      const f = odak || secili, s = f ? komsu(f) : null;
      daireler.attr("opacity", d => !s || s.has(d.id) ? 1 : .15);
      cizgiler.attr("opacity", e => !s ? .35 : (e.h===f || e.t===f) ? .95 : .04).attr("stroke-width", e => s && (e.h===f||e.t===f) ? 1.6 : 1);
      yazilar.attr("opacity", d => { if (s) return s.has(d.id) ? 1 : 0; return d.ana || (!ince && (derece[d.id]||0) >= 4) ? 1 : 0; });
    }
    anaAg.boya = boya; boya();
  }
  function sec(id) {
    secili = secili === id ? null : id;
    document.querySelectorAll("[data-filtre]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filtre === (secili||""))));
    anaAg.boya && anaAg.boya(); yazPanel(secili);
  }
  function yazPanel(id) {
    if (!id) { panel.innerHTML = `<h3>Bir isim seçin</h3><p class="soluk">Daireye dokunun ya da üstteki düğmelerden birini seçin. Seçilen kişinin hocaları, talebeleri ve akranları burada, kimden ne aldığıyla birlikte listelenir.</p>`; return; }
    const k = A.kisiler[id], h = A.kenarlar.filter(e => e.t===id && e.tur!=="akran"), t = A.kenarlar.filter(e => e.h===id && e.tur!=="akran"), ak = A.kenarlar.filter(e => e.tur==="akran" && (e.h===id||e.t===id));
    const li = (e, kim) => `<li><b>${sayfa(kim) ? `<a href="${sayfa(kim)}">${esc(ad(kim))}</a>` : esc(ad(kim))}</b>${e.tur==="ihtilafli" ? ' <span class="etiket" style="color:var(--ihtilaf)">ihtilaflı</span>' : ""}<br><span class="soluk">${esc(e.not)}</span> ${kaynakLink(e.k)}</li>`;
    panel.innerHTML = `<div class="etiketler"><span class="etiket" style="--renk:${renk(k.bolge)}"><span class="nokta"></span>${esc(BOL[k.bolge].isim)}</span></div>
      <h3>${esc(ad(id))}</h3><p class="soluk">${esc(k.not)}</p>
      ${sayfa(id) ? `<p><a class="dugme" href="${sayfa(id)}">Ayrıntılı sayfası →</a></p>` : ""}
      ${h.length ? `<h3>Hocaları (bu atlasta)</h3><ul>${h.map(e => li(e, e.h)).join("")}</ul>` : ""}
      ${t.length ? `<h3>Talebeleri (bu atlasta)</h3><ul>${t.map(e => li(e, e.t)).join("")}</ul>` : ""}
      ${ak.length ? `<h3>Akranları</h3><ul>${ak.map(e => li(e, e.h===id ? e.t : e.h)).join("")}</ul>` : ""}`;
  }
  document.querySelectorAll("[data-filtre]").forEach(b => b.addEventListener("click", () => sec(b.dataset.filtre || null)));
  const ro = new ResizeObserver(() => ciz()); ro.observe(svg);
  window.addEventListener("tema-degisti", ciz);
  yazPanel(null);
}

/* ---------- KİŞİNİN KENDİ AĞI ---------- */
function miniAg(kap) {
  const svg = kap.querySelector("svg"), M = kap.dataset.merkez;
  const sira = A.bolgeler.map(b => b.id), bs = id => sira.indexOf(A.kisiler[id].bolge);
  const hoca = A.kenarlar.filter(e => e.t===M && e.tur!=="akran").map(e => ({id: e.h, e})).sort((a,b) => bs(a.id)-bs(b.id));
  const tal = A.kenarlar.filter(e => e.h===M && e.tur!=="akran").map(e => ({id: e.t, e})).sort((a,b) => bs(a.id)-bs(b.id));
  const akr = A.kenarlar.filter(e => e.tur==="akran" && (e.h===M||e.t===M)).map(e => ({id: e.h===M ? e.t : e.h, e}));
  const iki = t => { const p = t.split(" "); if (p.length < 3) return [t, ""]; let i = Math.ceil(p.length/2); return [p.slice(0,i).join(" "), p.slice(i).join(" ")]; };
  function ciz() {
    const W = svg.clientWidth; if (!W) return;
    const enCok = W < 520 ? 3 : W < 760 ? 4 : 7, satirH = 92;
    const sat = list => { const r = []; for (let i=0;i<list.length;i+=enCok) r.push(list.slice(i,i+enCok)); return r; };
    const U = sat(hoca), Al = sat(tal);
    const ustH = 34 + U.length*satirH, ortaH = 150, altH = 34 + Al.length*satirH, H = ustH + ortaH + altH;
    kap.style.height = H + "px"; svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const mx = W/2, my = ustH + ortaH/2;
    let s = `<defs><marker id="ok2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="${css("--murekkep-2")}"/></marker></defs>`;
    s += `<text class="bolge-yazi" x="12" y="20" fill="${css("--murekkep-2")}">HOCALARI</text><text class="bolge-yazi" x="12" y="${ustH+ortaH+20}" fill="${css("--murekkep-2")}">TALEBELERİ</text>`;
    const noktalar = [];
    U.forEach((r, ri) => r.forEach((o, i) => noktalar.push({...o, x: W*(i+.5)/r.length, y: 52 + ri*satirH, ust: true})));
    Al.forEach((r, ri) => r.forEach((o, i) => noktalar.push({...o, x: W*(i+.5)/r.length, y: ustH + ortaH + 52 + ri*satirH, ust: false})));
    const yol = (x1,y1,x2,y2,tur) => `<path d="M${x1},${y1} C${x1},${(y1+y2)/2} ${x2},${(y1+y2)/2} ${x2},${y2}" fill="none" stroke="${tur==="ihtilafli" ? css("--ihtilaf") : css("--murekkep-2")}" stroke-width="1.2" opacity=".4" ${tur==="ihtilafli" ? 'stroke-dasharray="4 3"' : ""} marker-end="url(#ok2)"/>`;
    noktalar.forEach(o => s += o.ust ? yol(o.x, o.y + 40, mx, my - 28, o.e.tur) : yol(mx, my + 28, o.x, o.y - 16, o.e.tur));
    akr.forEach((o, i) => { o.x = i%2 ? Math.min(W-70, mx + W*.3) : Math.max(70, mx - W*.3); o.y = my - 14 + Math.floor(i/2)*60;
      s += `<line x1="${mx}" y1="${my}" x2="${o.x}" y2="${o.y}" stroke="${css("--altin")}" stroke-width="1.5" stroke-dasharray="5 4"/>`; });
    const dug = o => {
      const k = A.kisiler[o.id], ana = k.ana, r = ana ? 11 : 7, url = sayfa(o.id), [a1, a2] = iki(k.isim);
      let g = `<title>${esc(ad(o.id))} — ${esc(o.e.not)}</title>`;
      if (ana) g += `<rect x="${o.x-62}" y="${o.y-16}" width="124" height="72" rx="10" fill="${css("--vurgu-acik")}" stroke="${css("--altin")}" stroke-width="1.5"/>`;
      g += `<circle cx="${o.x}" cy="${o.y}" r="${r}" fill="${renk(k.bolge)}" stroke="${ana ? css("--altin") : css("--kart")}" stroke-width="${ana ? 3 : 1.5}"/>`;
      g += `<text class="dugum-yazi${ana ? " ana" : ""}" x="${o.x}" y="${o.y + r + 14}" text-anchor="middle" style="font-size:${ana ? 12.5 : 11.5}px">${esc(a1)}</text>`;
      if (a2) g += `<text class="dugum-yazi${ana ? " ana" : ""}" x="${o.x}" y="${o.y + r + 28}" text-anchor="middle" style="font-size:${ana ? 12.5 : 11.5}px">${esc(a2)}</text>`;
      g += `<text x="${o.x}" y="${o.y + r + (a2 ? 42 : 28)}" text-anchor="middle" style="font-size:10.5px;font-weight:600" fill="${renk(k.bolge)}">${esc(BOL[k.bolge].isim)} · ö. ${k.olum}</text>`;
      return url ? `<a href="${url}">${g}</a>` : `<g>${g}</g>`;
    };
    s += noktalar.map(dug).join("") + akr.map(o => dug({...o, y: o.y})).join("");
    const k = A.kisiler[M];
    s += `<circle cx="${mx}" cy="${my}" r="24" fill="${renk(k.bolge)}" stroke="${css("--altin")}" stroke-width="4"/><text class="dugum-yazi ana" x="${mx}" y="${my+44}" text-anchor="middle" style="font-size:15px">${esc(k.isim)}</text>`;
    svg.innerHTML = s;
  }
  const ro = new ResizeObserver(() => ciz()); ro.observe(svg);
  window.addEventListener("tema-degisti", ciz);
}

/* ---------- RIHLE HARİTASI (bugünkü harita) ---------- */
const ULKE = {"Turkey":"Türkiye","Syria":"Suriye","Iraq":"Irak","Iran":"İran","Saudi Arabia":"Suudi Arabistan","Egypt":"Mısır","Yemen":"Yemen","Jordan":"Ürdün","Kuwait":"Kuveyt","Oman":"Umman","Turkmenistan":"Türkmenistan","Uzbekistan":"Özbekistan","Afghanistan":"Afganistan","Lebanon":"Lübnan","Azerbaijan":"Azerbaycan","Sudan":"Sudan","Pakistan":"Pakistan"};
const ULKE_YER = {"Türkiye":[33,39.3],"Suriye":[38.6,34.6],"Irak":[43.2,32.6],"İran":[54.5,32.2],"Suudi Arabistan":[44.5,24],"Mısır":[29.5,26.5],"Yemen":[47,15.8],"Ürdün":[37.1,30.8],"Umman":[56.5,20.5],"Türkmenistan":[59,39.5],"Özbekistan":[63.5,41.3],"Afganistan":[65,33.5],"Sudan":[31.5,17]};
function rihle(kap) {
  const svg = kap.querySelector("svg"), R = A.rihle[kap.dataset.merkez];
  function ciz() {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W || !H || !window.DUNYA) return;
    const kullan = new Set([...(R.rota||[]), ...(R.duraklar||[]), ...(R.ek||[]), ...(R.belirsiz||[]), ...(R.hayal||[]), R.merkez, R.son].filter(Boolean));
    const pts = [...kullan].map(n => A.sehir[n].slice(0,2));
    let lo0 = Math.min(...pts.map(p=>p[0]))-3, lo1 = Math.max(...pts.map(p=>p[0]))+3, la0 = Math.min(...pts.map(p=>p[1]))-2.5, la1 = Math.max(...pts.map(p=>p[1]))+2.5;
    const proj = d3.geoMercator().fitExtent([[14,14],[W-(W<560?64:90),H-14]], {type:"MultiPoint", coordinates:[[lo0,la0],[lo1,la1],[lo0,la1],[lo1,la0]]});
    const path = d3.geoPath(proj), P = n => proj(A.sehir[n].slice(0,2));
    const k = koyu(), deniz = k ? "#14303b" : "#cfe6ef", kara = k ? "#2a2a2a" : "#f4f1ea", sinir = k ? "#555" : "#c9c2b3";
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    let s = `<defs><marker id="ok3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0,0L10,5L0,10z" fill="${css("--vurgu")}"/></marker><clipPath id="kirp"><rect width="${W}" height="${H}"/></clipPath></defs>`;
    s += `<rect width="${W}" height="${H}" fill="${deniz}"/><g clip-path="url(#kirp)">`;
    window.DUNYA.features.forEach(f => s += `<path d="${path(f)}" fill="${kara}" stroke="${sinir}" stroke-width=".8"/>`);
    window.DUNYA.features.forEach(f => { const tr = ULKE[f.properties.n]; const yer = tr && ULKE_YER[tr]; if (!yer) return; const [x,y] = proj(yer); if (x<20||x>W-20||y<20||y>H-20) return;
      s += `<text x="${x}" y="${y}" text-anchor="middle" style="font-size:${W<560?10:12}px;letter-spacing:.12em;font-weight:500" fill="${k ? "#777" : "#a39a88"}">${esc(tr.toLocaleUpperCase("tr"))}</text>`; });
    const yay = (a, b, tip) => { const [x1,y1] = P(a), [x2,y2] = P(b), dx=x2-x1, dy=y2-y1, cx=(x1+x2)/2 - dy*.16, cy=(y1+y2)/2 + dx*.16;
      const st = {ana:[css("--vurgu"),2.2,""], ek:[css("--vurgu"),1.2,'stroke-dasharray="2 3"'], belirsiz:[css("--murekkep-2"),1.2,'stroke-dasharray="5 4"'], hayal:[css("--ihtilaf"),1.6,'stroke-dasharray="5 4"'], son:[css("--altin"),2.4,""]}[tip];
      return `<path d="M${x1},${y1} Q${cx},${cy} ${x2},${y2}" fill="none" stroke="${st[0]}" stroke-width="${st[1]}" ${st[2]} opacity=".9" ${tip==="ana"||tip==="son" ? 'marker-end="url(#ok3)"' : ""}/>`; };
    const bas = R.merkez || R.rota[0];
    if (R.rota) for (let i=0;i<R.rota.length-1;i++) if (R.rota[i]!==R.rota[i+1]) s += yay(R.rota[i], R.rota[i+1], "ana");
    (R.duraklar||[]).forEach(d => s += yay(bas, d, "ana"));
    (R.ek||[]).forEach(d => s += yay(bas, d, "ek"));
    (R.belirsiz||[]).forEach(d => s += yay(bas, d, "belirsiz"));
    (R.hayal||[]).forEach(d => s += yay(bas, d, "hayal"));
    if (R.son) s += yay(bas, R.son, "son");
    const sol = ["Vâsıt","Basra","Nîl","Remle","Askalan","Beyrut","Beysân","Kudüs","Misis","Halep"];
    [...kullan].forEach(n => {
      const [x, y] = P(n), b = A.sehir[n][2], mer = n === bas;
      s += `<circle cx="${x}" cy="${y}" r="${mer ? 7 : 4.5}" fill="${b ? renk(b) : css("--murekkep-2")}" stroke="${mer ? css("--altin") : "#fff"}" stroke-width="${mer ? 3 : 1.2}"><title>${esc(n)} — bugün: ${esc(A.modern[n]||"")}</title></circle>`;
      const l = sol.includes(n);
      s += `<text class="dugum-yazi" x="${x + (l ? -8 : 8)}" y="${y + 4}" text-anchor="${l ? "end" : "start"}" style="font-size:${mer ? 13 : 11}px;font-weight:${mer ? 650 : 500}">${esc(n)}${R.son===n ? " †" : ""}${(R.hayal||[]).includes(n) ? " (gidemedi)" : ""}</text>`;
    });
    s += `</g>`;
    svg.innerHTML = s;
  }
  const ro = new ResizeObserver(() => ciz()); ro.observe(svg);
  window.addEventListener("tema-degisti", ciz);
}

document.querySelectorAll("[data-ana-ag]").forEach(anaAg);
document.querySelectorAll("[data-mini-ag]").forEach(miniAg);
document.querySelectorAll("[data-rihle]").forEach(rihle);
}
