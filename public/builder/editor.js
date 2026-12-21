// Website editor opened from the customer's private link (/ui/<code>).
// The design the customer chose in the request form is locked; old requests without a choice can pick any design.
// Flow: edit -> Preview my website -> Back to edit or Final submit -> website address.
import { css, siteHtml, designs, styleChoices } from "./render.js";
import { templates, catalog } from "./templates-data.js";
import { FORMS, ITEM_SPEC, EXTRA_KINDS, PAGE_DEFAULT, kindLabel, FAMILY_LABEL } from "./forms.js";
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const code = location.pathname.match(/^\/ui\/([a-z0-9]+)\/?$/)?.[1];
const DRAFT = "sgt-ui-" + code;
let locked = false, ready = false;
// keep the customer's work on this device until Final submit (photos may not fit: then only the text is kept)
function saveDraft(){
  if (!ready || !code) return;
  try { localStorage.setItem(DRAFT, JSON.stringify({type, data})); }
  catch { try { localStorage.setItem(DRAFT, JSON.stringify({type, data:{...data, logo:"", heroImg:"", aboutImg:"", photos:(data.photos || []).map(p => ({...p, img:""})), items:(data.items || []).map(i => ({...i, img:""}))}})); } catch {} }
}
const $ = id => document.getElementById(id);
const cap = s => s[0].toUpperCase() + s.slice(1);
const isPro = t => !!designs[t];
const famOf = t => designs[t] ? designs[t].family : "more";
const start = decodeURIComponent(location.hash.slice(1));
let type = templates[start] ? start : "business", data = structuredClone(templates[type]);
const current = () => $("preview").firstElementChild?.dataset.page || "home";
// _edit hides the law-firm disclaimer pop-up while editing; it shows only when its own box is in focus.
// while a Hindi box is in focus the preview shows the Hindi website (viewLang), without changing the saved language
let viewLang = "";
const render = (page = current(), disc = false) => { $("preview").innerHTML = siteHtml({...data, _edit:!disc, ...(viewLang ? {lang:viewLang} : {})}, type, page); saveDraft(); };

function el(tag, props = {}){ return Object.assign(document.createElement(tag), props); }
function shrink(file, max, kind, done){
  const img = new Image();
  img.onload = () => {
    const r = Math.min(1, max / Math.max(img.width, img.height));
    const c = el("canvas", {width:Math.round(img.width*r), height:Math.round(img.height*r)});
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(img.src);
    done(c.toDataURL(kind, 0.8));
  };
  img.onerror = () => $("msg").textContent = "That file could not be opened. Choose a JPG or PNG image.";
  img.src = URL.createObjectURL(file);
}
const picker = (max, kind, done) => el("input", {type:"file", accept:"image/*", onchange:e => e.target.files[0] && shrink(e.target.files[0], max, kind, done)});

const kindHints = {steps:["Step","What happens"], team:["Name","Role or qualification"], reviews:["Customer name","Their review"]};
const kindSamples = {
  steps:"Contact us: Call or send a message\nWe plan: We understand what you need\nWe deliver: On time, as agreed",
  pricing:"Basic: ₹999: First thing included, Second thing included\nStandard: ₹1,999: Everything in Basic, One more thing\nPremium: ₹3,999: Everything in Standard, Priority support",
  team:"Name: Role\nName: Role\nName: Role",
  reviews:"Customer name: Paste a real review from a customer here.\nCustomer name: Keep it short and true.",
  brands:"Brand one\nBrand two\nBrand three\nBrand four"
};

const DEV_PAGE_NAMES = {tm:{seva:"Seva & Puja"}, gs:{seva:"Gau Seva"}};
const pageName = page => (data.menu && data.menu[page]) || (DEV_PAGE_NAMES[famOf(type)] || {})[page] || PAGE_DEFAULT[page];
function pagesFor(t = type){ return FORMS[famOf(t)] || FORMS.more; }
// list-style boxes: which ones are "Title: detail" pairs and what their two boxes say
const pairHints = key => {
  const f = famOf(type);
  if (key === "list") return f === "lw" ? ["Practice area","What it covers"] : f === "ca" ? ["Service","What it covers"] : ["Title","Detail"];
  if (key === "ticker") return f === "ca" ? ["Due date name","Date"] : null;
  if (key === "stats") return isPro(type) ? ["Number, e.g. 20+","What it means"] : null;
  if (key === "why") return ["Point","Short explanation"];
  return null;
};

function itemsField(page, text){
  const spec = ITEM_SPEC[famOf(type)], box = el("div");
  if (!Array.isArray(data.items)) data.items = [];
  const show = () => render(page);
  const draw = () => {
    box.innerHTML = "";
    box.append(el("label", {textContent:text}));
    data.items.forEach((it, i) => {
      const row = el("div", {className:"row item"});
      for (const [k, hint, kind] of spec.cols){
        if (kind === "img"){
          const ph = el("div", {className:"iph"});
          if (it.img) ph.append(el("img", {src:it.img, alt:""}));
          const up = picker(800, "image/jpeg", v => { it.img = v; draw(); show(); });
          up.setAttribute("aria-label", hint);
          const lab = el("span", {textContent:it.img ? "Change photo" : hint});
          const pick = el("label", {className:"up"}); pick.append(lab, up);
          ph.append(pick);
          if (it.img) ph.append(el("button", {type:"button", textContent:"Remove photo", onclick:() => { it.img = ""; draw(); show(); }}));
          row.append(ph);
        } else if (Array.isArray(kind)){
          const s = el("select", {onfocus:show, onchange:ev => { it[k] = ev.target.value; show(); }});
          for (const o of kind[1]) s.add(new Option(o || "No label", o));
          s.value = it[k] || ""; s.setAttribute("aria-label", hint);
          row.append(s);
        } else {
          const inp = el("input", {value:it[k] || "", placeholder:hint, onfocus:show, oninput:ev => { it[k] = ev.target.value; show(); }});
          inp.setAttribute("aria-label", hint);
          row.append(inp);
        }
      }
      const tools = el("div", {className:"rtools"});
      if (i > 0) tools.append(el("button", {type:"button", textContent:"Move up", onclick:() => { data.items.splice(i - 1, 0, data.items.splice(i, 1)[0]); draw(); show(); }}));
      tools.append(el("button", {type:"button", textContent:"Remove", onclick:() => { data.items.splice(i, 1); draw(); show(); }}));
      row.append(tools);
      box.append(row);
    });
    box.append(el("button", {className:"add", textContent:spec.add, onclick:() => { data.items.push(structuredClone(spec.blank)); draw(); show(); }}));
  };
  draw();
  return box;
}

// Temple and gaushala designs: every text box has a Hindi box (key + "Hi"); list rows stay in the same order.
const isDev = (t = type) => ["tm","gs"].includes(famOf(t));
const DEV_PAIRS = {timings:["When","Time"], aarti:["Aarti","Time"], events:["Festival","Date · detail"], list:["Seva","Price · detail"], schedule:["Time","What happens"], bank:["Detail","Value"], donateFor:["For","What it pays for"], contact:["Phone / Email / Address","Number, email or address"], stats:["Number, e.g. 350+","What it means"], why:["Point","Short explanation"]};
const DEV_HI = {timings:["कब","समय"], aarti:["आरती","समय"], events:["उत्सव","तारीख़ · विवरण"], list:["सेवा","मूल्य · विवरण"], schedule:["समय","क्या होता है"], bank:["विवरण","मान"], donateFor:["किसके लिए","क्या होता है"], contact:["फ़ोन / ईमेल / पता","मान"], stats:["संख्या","अर्थ"], why:["बिंदु","छोटा विवरण"]};
const DEV_TEXTAREA = ["intro","about","darshanNote","annadan","adoptNote","donateNote","volunteerIntro","visitIntro","itemsIntro","servicesIntro","donateIntro"];
function devField(page, key, text){
  const box = el("div");
  const show = () => render(page);
  const draw = () => {
    box.innerHTML = "";
    box.append(el("label", {textContent:text}));
    if (key === "lang"){
      const s = el("select", {onfocus:show, onchange:e => { data.lang = e.target.value; viewLang = ""; show(); }});
      s.add(new Option("English (visitors can switch to Hindi)", "en")); s.add(new Option("हिंदी (visitors can switch to English)", "hi"));
      s.value = data.lang === "hi" ? "hi" : "en"; box.append(s); return;
    }
    if (key === "qrImg"){
      box.append(picker(700, "image/png", v => { data.qrImg = v; draw(); show(); }));
      if (data.qrImg) box.append(el("img", {src:data.qrImg, height:90}), el("button", {className:"add", textContent:"Remove", onclick:() => { data.qrImg = ""; draw(); show(); }}));
      return;
    }
    if (["upi","upiName","whatsapp"].includes(key)){
      box.append(el("input", {value:data[key] || "", placeholder:key === "whatsapp" ? "10-digit mobile number" : "", onfocus:show, oninput:e => { data[key] = e.target.value; show(); }}));
      return;
    }
    if (key === "ticker" || DEV_PAIRS[key]){
      const pair = DEV_PAIRS[key], hiHints = DEV_HI[key];
      const en = String(data[key] || "").split("\n"), hi = String(data[key + "Hi"] || "").split("\n");
      while (hi.length < en.length) hi.push("");
      const store = () => { data[key] = en.join("\n"); data[key + "Hi"] = hi.slice(0, en.length).join("\n"); };
      const inp = (v, hint, set, lang) => { const i = el("input", {value:v ?? "", placeholder:hint, onfocus:() => { viewLang = lang || "en"; show(); }, oninput:e => { set(e.target.value); store(); show(); }}); if (lang) i.lang = lang; return i; };
      const two = (arr, i, hints, lang) => { if (!pair) return [inp(arr[i], hints, v => arr[i] = v, lang)]; let [h, ...r] = String(arr[i] || "").split(":"); r = r.join(":").trim(); const join = () => arr[i] = h || r ? `${h.trim()}: ${r}` : ""; return [inp(h, hints[0], v => { h = v; join(); }, lang), inp(r, hints[1], v => { r = v; join(); }, lang)]; };
      en.forEach((_, i) => {
        const row = el("div", {className:"row"});
        row.append(el("small", {textContent:"English"}), ...two(en, i, pair || "Line", ""), el("small", {textContent:"हिंदी"}), ...two(hi, i, hiHints || "हिंदी में", "hi"));
        const tools = el("div", {className:"rtools"});
        if (i > 0) tools.append(el("button", {textContent:"Move up", onclick:() => { [en[i - 1], en[i]] = [en[i], en[i - 1]]; [hi[i - 1], hi[i]] = [hi[i], hi[i - 1]]; store(); draw(); show(); }}));
        tools.append(el("button", {textContent:"Remove", onclick:() => { en.splice(i, 1); hi.splice(i, 1); store(); draw(); show(); }}));
        row.append(tools);
        box.append(row);
      });
      box.append(el("button", {className:"add", textContent:"+ Add more", onclick:() => { en.push(pair ? "New: " : "New"); hi.push(""); store(); draw(); show(); }}));
      return;
    }
    const tag = DEV_TEXTAREA.includes(key) ? "textarea" : "input";
    const en = el(tag, {value:data[key] ?? "", onfocus:() => { viewLang = "en"; show(); }, oninput:e => { data[key] = e.target.value; show(); }});
    const hi = el(tag, {value:data[key + "Hi"] ?? "", placeholder:"हिंदी में लिखें", lang:"hi", onfocus:() => { viewLang = "hi"; show(); }, oninput:e => { data[key + "Hi"] = e.target.value; show(); }});
    hi.setAttribute("aria-label", text + " in Hindi");
    box.append(en, el("small", {textContent:"हिंदी"}), hi);
  };
  draw();
  return box;
}

function field(page, key, text){
  if (isDev() && !["logo","heroImg","aboutImg","items","photos"].includes(key)) return devField(page, key, text);
  const box = el("div");
  const show = () => render(page, key === "disclaimer" || key === "disclaimerTitle");
  if (key === "items") return itemsField(page, text);
  const input = (value, hint, set) => el(["intro","about","contact","hours","footerNote","disclaimer"].includes(key) ? "textarea" : "input",
    {value:value ?? "", placeholder:hint, onfocus:show, oninput:e => { set(e.target.value); show(); }});
  const draw = () => {
    box.innerHTML = "";
    box.append(el("label", {textContent:text}));
    if (key === "logo" || key === "heroImg" || key === "aboutImg"){
      box.append(picker(key === "logo" ? 240 : 1600, key === "logo" ? "image/png" : "image/jpeg", v => { data[key] = v; draw(); show(); }));
      if (data[key]) box.append(el("img", {src:data[key], height:50}), el("button", {className:"add", textContent:"Remove", onclick:() => { data[key] = ""; draw(); show(); }}));
    } else if (["list","why","faq","stats","photos","ticker","extra"].includes(key)){
      const isPhoto = key === "photos", kind = data.extraKind || "steps";
      const triple = key === "extra" && kind === "pricing";
      const tripleHints = ["Name","Price","What's included (use commas)"];
      const hints = key === "extra" ? kindHints[kind] : pairHints(key);
      const pair = !!hints;
      const rows = isPhoto ? data.photos : String(data[key] || "").split("\n");
      const store = () => { if (!isPhoto) data[key] = rows.join("\n"); };
      rows.forEach((value, i) => {
        const row = el("div", {className:"row"});
        if (isPhoto && famOf(type) === "lw"){
          let [n, ...r] = String(value.cap || "").split(":"); r = r.join(":").trim();
          const join = () => value.cap = r ? `${n}: ${r}` : n;
          row.append(input(n, "Name, e.g. Adv. Asha Rao", v => { n = v; join(); }), input(r, "Role, e.g. Partner, family law", v => { r = v; join(); }), picker(700, "image/jpeg", v => { value.img = v; draw(); show(); }));
          if (value.img) row.append(el("img", {src:value.img}));
        } else if (isPhoto){
          row.append(input(value.cap, "Caption", v => value.cap = v), picker(900, "image/jpeg", v => { value.img = v; draw(); show(); }));
          if (value.img) row.append(el("img", {src:value.img}));
        } else if (triple){
          let [n, p, ...f] = value.split(":"); p = (p || "").trim(); f = f.join(":").trim();
          const join = () => { rows[i] = `${n}: ${p}: ${f}`; store(); };
          row.append(input(n, tripleHints[0], v => { n = v; join(); }), input(p, tripleHints[1], v => { p = v; join(); }), input(f, tripleHints[2], v => { f = v; join(); }));
        } else if (pair){
          let [h, ...r] = value.split(":"), d = r.join(":").trim();
          const join = () => { rows[i] = h || d ? `${h}: ${d}` : ""; store(); };
          row.append(input(h, hints[0], v => { h = v; join(); }), input(d, hints[1], v => { d = v; join(); }));
        } else row.append(input(value, text, v => { rows[i] = v; store(); }));
        row.append(el("button", {textContent:"Remove", onclick:() => { rows.splice(i, 1); store(); draw(); show(); }}));
        box.append(row);
      });
      box.append(el("button", {className:"add", textContent:isPhoto ? (famOf(type) === "lw" ? "+ Add advocate" : "+ Add photo") : "+ Add more", onclick:() => { rows.push(isPhoto ? {cap:famOf(type) === "lw" ? "Advocate name: Role" : "New work", img:""} : ""); store(); draw(); show(); }}));
    } else box.append(input(data[key], key === "ctaText" ? "Contact us" : "", v => data[key] = v));
    if (/title$/i.test(key) && !isPro(type)){
      const sel = el("select", {onfocus:show, onchange:e => { data[key + "Align"] = e.target.value; show(); }});
      sel.setAttribute("aria-label", text + " position");
      for (const [v, t] of [["","Design default"],["left","Left"],["center","Middle"],["right","Right"]]) sel.add(new Option("Position: " + t, v));
      sel.value = data[key + "Align"] || "";
      box.append(sel);
    }
  };
  draw();
  return box;
}
function menuField(page){
  const box = el("div");
  box.append(el("label", {textContent:"Name in the menu"}), el("input", {value:(data.menu && data.menu[page]) || "", placeholder:page === "extra" ? (data.extraTitle || "More") : PAGE_DEFAULT[page] || cap(page), onfocus:() => render(page), oninput:e => { data.menu = {...(data.menu || {}), [page]:e.target.value}; render(page); }}));
  if (isDev()) box.append(el("small", {textContent:"हिंदी"}), el("input", {value:(data.menuHi && data.menuHi[page]) || "", lang:"hi", placeholder:"मेनू में नाम (हिंदी)", onfocus:() => render(page), oninput:e => { data.menuHi = {...(data.menuHi || {}), [page]:e.target.value}; render(page); }}));
  return box;
}
const group = (title, open) => { const g = el("details"); g.innerHTML = `<summary>${title}</summary>`; g.open = !!open; return g; };

function extraGroup(){
  const g = group("Extra page <b class=\"new\">New</b>");
  const show = () => render(data.extraOn ? "extra" : "home");
  const on = el("label", {className:"check"});
  const box = el("input", {type:"checkbox", checked:!!data.extraOn, onchange:e => {
    data.extraOn = e.target.checked;
    if (data.extraOn && !String(data.extra || "").trim()){ data.extra = kindSamples[data.extraKind || "steps"]; data.extraTitle = data.extraTitle || "How it works"; }
    buildFields(); show();
  }});
  on.append(box, " Add a 6th page to my website");
  g.append(on);
  if (data.extraOn){
    const kind = el("select", {onchange:e => {
      const old = data.extraKind || "steps"; data.extraKind = e.target.value;
      if (!String(data.extra || "").trim() || data.extra === kindSamples[old] || data.extra === templates[type].extra) data.extra = kindSamples[data.extraKind];
      const names = {steps:"How it works", pricing:"Prices", team:"Our team", reviews:"Reviews", brands:"Brands we stock"};
      if (!data.extraTitle || Object.values(names).includes(data.extraTitle) || data.extraTitle === templates[type].extraTitle) data.extraTitle = names[data.extraKind];
      buildFields(); show();
    }});
    const allowed = EXTRA_KINDS[famOf(type)];
    for (const [v, t] of styleChoices.extraKinds) if (!allowed || allowed.includes(v) || v === data.extraKind) kind.add(new Option(t, v));
    kind.value = data.extraKind || "steps";
    const k = el("div"); k.append(el("label", {textContent:"What should this page show?"}), kind);
    g.append(k, field("extra", "extraTitle", "Page heading"));
    if (isPro(type)) g.append(field("extra", "extraIntro", "Short line under the heading"));
    g.append(field("extra", "extra", "Items"), menuField("extra"));
  }
  return g;
}

function styleGroup(){
  const g = group("Style <b class=\"new\">New</b>");
  const show = () => render();
  const sw = el("div", {className:"sw"});
  const paint = () => [...sw.children].forEach(b => b.setAttribute("aria-pressed", (b.dataset.c || "") === (data.accent || "")));
  const def = el("button", {className:"def", textContent:"Default", title:"Colour of the design", onclick:() => { data.accent = ""; paint(); show(); }});
  def.dataset.c = ""; sw.append(def);
  for (const c of styleChoices.colors){ const b = el("button", {title:c, onclick:() => { data.accent = c; paint(); show(); }}); b.dataset.c = c; b.style.background = c; b.setAttribute("aria-label", "Colour " + c); sw.append(b); }
  const custom = el("input", {type:"color", value:data.accent || "#e11d2a", title:"Pick any colour", oninput:e => { data.accent = e.target.value; paint(); show(); }});
  custom.setAttribute("aria-label", "Pick any colour");
  sw.append(custom); paint();
  const c1 = el("div"); c1.append(el("label", {textContent:"Main colour"}), sw);
  const sel = (key, text, opts) => { const d = el("div"), s = el("select", {onchange:e => { data[key] = e.target.value; show(); }}); for (const [v, t] of opts) s.add(new Option(t, v)); s.value = data[key] || ""; d.append(el("label", {textContent:text}), s); return d; };
  const txt = (key, text, hint, page) => { const d = el("div"); d.append(el("label", {textContent:text}), el("input", {value:data[key] || "", placeholder:hint, onfocus:() => render(page || current()), oninput:e => { data[key] = e.target.value; render(page || current()); }})); return d; };
  g.append(c1, sel("font", "Font style", styleChoices.fonts), sel("corners", "Corners", styleChoices.corners),
    ...(famOf(type) === "fa" || isDev() ? [] : [txt("announce", "Top announcement bar", "For example: Free delivery this week"), txt("whatsapp", "WhatsApp number (adds a chat button)", "10-digit mobile number")]),
    txt("instagram", "Instagram", "Username or link", "contact"), txt("facebook", "Facebook", "Page name or link", "contact"), txt("linkedin", "LinkedIn", "Profile or link", "contact"));
  const vis = el("div"); vis.append(el("label", {textContent:"Show on my website"}));
  const devVis = [["hideStats","Highlights","home"],["hideTicker","Announcements strip","home"]].concat(famOf(type) === "gs" ? [["hideWhy","How we care","about"]] : []);
  for (const [k, t, p] of isDev() ? devVis : [famOf(type) === "nw" ? null : ["hideStats","Highlights","home"],["hideWhy","Why choose us","about"],["hideFaq","Common questions","services"],["hideHours","Working hours","contact"]].concat(isPro(type) && famOf(type) !== "ca" ? [["hideTicker","Scrolling strip","home"]] : [], famOf(type) === "lw" ? [["hideDisclaimer","Disclaimer pop-up","contact"]] : []).filter(Boolean)){
    const l = el("label", {className:"check"});
    l.append(el("input", {type:"checkbox", checked:!data[k], onchange:e => { data[k] = !e.target.checked; render(p); }}), " " + t);
    vis.append(l);
  }
  g.append(vis);
  return g;
}

function buildFields(){
  const open = [...$("fields").querySelectorAll("details")].map(d => d.open);
  $("fields").innerHTML = "";
  const pages = pagesFor();
  for (const page in pages){
    const g = group(`${esc(pageName(page))} page`, page === "home");
    for (const key in pages[page]) g.appendChild(field(page, key, pages[page][key]));
    g.appendChild(menuField(page));
    $("fields").appendChild(g);
  }
  if (isDev()) $("fields").append(styleGroup()); else $("fields").append(extraGroup(), styleGroup());
  if (open.length) [...$("fields").querySelectorAll("details")].forEach((d, i) => { if (i < open.length) d.open = open[i]; });
}
function pick(next){
  const edited = Object.fromEntries(Object.entries(data).filter(([k,v]) => JSON.stringify(v) !== JSON.stringify(templates[type][k])));
  // products, categories and stories belong to one business type: don't carry them into another
  if (famOf(next) !== famOf(type) && (isDev(next) || isDev(type))) for (const k of Object.keys(edited)) if (!["name","logo","contact","whatsapp","instagram","facebook","linkedin","accent","font","corners","upi","upiName","qrImg"].includes(k)) delete edited[k];
  if (famOf(next) !== famOf(type)) for (const k of ["items","list","ticker","extra","extraKind","extraTitle","extraIntro","menu","photos","stats","why","faq"]) delete edited[k];
  type = next; data = {...structuredClone(templates[type]), ...edited};
  $("fields").innerHTML = "";
  buildFields(); buildChoices(); render("home");
}
let family = famOf(type);
function buildChoices(){
  $("industry").innerHTML = "";
  for (const c of catalog){
    const b = el("button", {textContent:c.label, onclick:() => { family = c.id; buildChoices(); }});
    b.setAttribute("aria-pressed", c.id === family);
    $("industry").append(b);
  }
  $("template").innerHTML = "";
  for (const key of catalog.find(c => c.id === family).items){
    const b = document.createElement("button");
    b.setAttribute("aria-pressed", key === type);
    const d = designs[key];
    b.innerHTML = `<i class="${key}" style="background:var(--bg);color:var(--ink)"><em style="font-family:var(--fd,Sora);font-weight:var(--fw,700)">Aa</em><s style="background:var(--acc,var(--main))"></s></i><b>${d ? d.name : cap(key)}</b><small>${d ? d.note : "Classic"}</small>`;
    b.onclick = () => pick(key);
    $("template").appendChild(b);
  }
}
$("dk").onclick = () => { $("preview").className = ""; $("dk").setAttribute("aria-pressed", true); $("mb").setAttribute("aria-pressed", false); };
$("mb").onclick = () => { $("preview").className = "mobile"; $("mb").setAttribute("aria-pressed", true); $("dk").setAttribute("aria-pressed", false); };


function screen(title, path, text){
  const box = el("div", {className:"screen"});
  box.append(el("h2", {textContent:title}));
  if (text) box.append(el("p", {textContent:text}));
  if (path){
    const url = location.origin + path;
    box.append(el("a", {className:"addr", href:path, target:"_blank", rel:"noopener", textContent:url}));
    const copy = el("button", {className:"act", textContent:"Copy address", onclick:() => navigator.clipboard?.writeText(url).then(() => copy.textContent = "Copied", () => copy.textContent = "Select the address and copy it")});
    const open = el("a", {className:"act ghost", href:path, target:"_blank", rel:"noopener", textContent:"Open my website"});
    const row = el("div", {className:"btns"}); row.append(open, copy); box.append(row);
  }
  document.body.replaceChildren(box);
}
async function call(options){
  const res = await fetch("/api/ui/" + code, options);
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error || "Please try again.");
  return out;
}
// preview: the whole website, the way visitors will see it
function showPreview(on){
  $("builder").hidden = on; $("pv").hidden = !on;
  if (on){ $("pv-site").innerHTML = siteHtml(data, type, "home"); $("pv-msg").textContent = ""; scrollTo(0, 0); $("pv-back").focus(); }
}
$("publish").onclick = () => showPreview(true);
$("pv-back").onclick = () => showPreview(false);
$("pv-submit").onclick = async () => {
  const body = JSON.stringify({type, data});
  if (new Blob([body]).size > 4000000) return $("pv-msg").textContent = "Your photos are too large. Press Back to edit, remove a few photos and try again.";
  $("pv-submit").disabled = $("pv-back").disabled = true;
  $("pv-msg").textContent = "Publishing your website...";
  try {
    const out = await call({method:"POST", headers:{"Content-Type":"application/json"}, body});
    try { localStorage.removeItem(DRAFT); } catch {}
    screen("Your website is live", out.path, "This is your website's address. Copy it and share it with your customers.");
  } catch (err) {
    $("pv-msg").textContent = err.message;
    $("pv-submit").disabled = $("pv-back").disabled = false;
  }
};
async function open(){
  if (!code) return screen("This page opens only with your private link.");
  try {
    const out = await call();
    if (out.path) return screen("Your website is already created", out.path, "Ask us if you need changes.");
    const f = out.fields || {};
    locked = !!templates[out.template];
    if (locked){ type = out.template; family = famOf(type); }
    data = structuredClone(templates[type]);
    data.name = out.name || data.name;
    if (out.name && isDev()) data.nameHi = ""; // the sample Hindi name would be another temple's: the English name shows until they type one
    const rows = [f.phone && `Phone: ${f.phone}`, f.email && `Email: ${f.email}`, f.address && `${famOf(type) === "lw" ? "Office" : "Address"}: ${f.address}`].filter(Boolean);
    if (rows.length) data.contact = rows.join("\n");
    if (rows.length && isDev()) data.contactHi = [f.phone && `फ़ोन: ${f.phone}`, f.email && `ईमेल: ${f.email}`, f.address && `पता: ${f.address}`].filter(Boolean).join("\n");
    try { const d = JSON.parse(localStorage.getItem(DRAFT)); if (d && templates[d.type] && (!locked || d.type === type)) { type = d.type; family = famOf(type); data = d.data; } } catch {}
    $("choose").hidden = locked;
    $("lock").hidden = !locked;
    if (locked) $("lock").innerHTML = `Your design: <b>${esc(designs[type] ? designs[type].name : cap(type))}</b> (${esc(FAMILY_LABEL[famOf(type)])}). Your business name and contact details are already filled in.`;
    $("builder").hidden = false;
    ready = true;
    buildFields(); buildChoices(); render("home");
  } catch (err) { screen(err.message); }
}
$("siteCss").textContent = css;
open();
