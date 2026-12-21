// Website templates: design (CSS) and page builder.
// v2 adds 9 industry designs (CA firm, clothing brand, hardware store), an optional 6th page and a Style panel.
// v3 adds 3 law firm designs (Chambers, Counsel, Noir), tagline, about photo, advocate profiles with photos,
// clickable contact details and an optional entry disclaimer (Bar Council of India rules).
// v3 also adds 3 newspaper designs (Broadsheet, Daily, Local): masthead, breaking strip, lead story and stories by section.
const legacyCss = `
.site{font-family:Manrope,system-ui,sans-serif;background:var(--bg);color:var(--ink);min-height:100vh;display:flex;flex-direction:column;container-type:inline-size}
.site h2,.site h3,.site .brand{font-family:Sora,system-ui,sans-serif;margin:0}
.site nav{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:16px 6%;background:#fff}
.site .brand{font-size:20px;font-weight:700;margin-right:auto}
.site nav button{border:0;background:none;font:inherit;color:var(--ink);padding:8px 14px;border-radius:99px;cursor:pointer}
.site .page{display:none;padding:56px 6%;flex:1}
.site[data-page=home] .home,.site[data-page=about] .about,.site[data-page=services] .services,.site[data-page=gallery] .gallery,.site[data-page=contact] .contact{display:block}
.site[data-page=home] [data-go=home],.site[data-page=about] [data-go=about],.site[data-page=services] [data-go=services],.site[data-page=gallery] [data-go=gallery],.site[data-page=contact] [data-go=contact]{background:var(--main);color:#fff}
.site h2{font-size:clamp(28px,5cqw,52px);line-height:1.15;max-width:18ch;margin-bottom:18px}
.site p{line-height:1.7;max-width:60ch;white-space:pre-line}
.site .banner{background:var(--ink);color:#fff;border-radius:28px;padding:64px 7%;position:relative;overflow:hidden}
.site .banner::after{content:"";position:absolute;width:260px;height:260px;border-radius:50%;border:48px solid var(--main);right:-90px;top:-90px}
.site .banner>*{position:relative;z-index:1}
.site .cta{margin-top:14px;border:0;border-radius:99px;padding:13px 26px;font:inherit;font-weight:700;background:var(--main);color:#fff;cursor:pointer}
.site .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:18px;margin-top:26px}
.site .card{background:#fff;border-radius:18px;padding:24px;border-top:6px solid var(--main)}
.site .tile{aspect-ratio:4/3;border-radius:18px;background:var(--main);color:#fff;display:flex;align-items:flex-end;padding:18px;font-weight:700}
.site .tile:nth-child(even){background:var(--ink)}
.site footer{padding:22px 6%;background:var(--ink);color:#fff}
.business{--bg:#f3f6fc;--ink:#0d1b3d;--main:#2f5bea}
.shop{--bg:#fdf4f6;--ink:#2d1030;--main:#d12e6a}
.portfolio{--bg:#f0f7f5;--ink:#08282a;--main:#0b8a72}
.restaurant{--bg:#fff8f1;--ink:#33160c;--main:#d9480f}
.clinic{--bg:#f2f9fd;--ink:#0b3350;--main:#0a7fc2}
.school{--bg:#f6f4fd;--ink:#22194d;--main:#6741d9}
.site nav{position:sticky;top:0;z-index:5;box-shadow:0 2px 12px #0001}
.site[data-page=home] .page{display:block}
.site .page+.page{border-top:1px solid #0001}
.site[data-page=home] .page{flex:none}
.site footer{margin-top:auto}
.site .stats .card{text-align:center;font-weight:700;font-size:18px}
.site h3.sub{margin-top:38px;font-size:22px}
.site details{background:#fff;border-radius:14px;padding:16px 20px;margin-top:12px}
.site summary{font-weight:700;cursor:pointer}
.site[data-page=home] .faq{display:none}
.site h2.al-left,.site h3.al-left{text-align:left;margin-left:0;margin-right:auto}
.site h2.al-center,.site h3.al-center{text-align:center;margin-left:auto;margin-right:auto}
.site h2.al-right,.site h3.al-right{text-align:right;margin-left:auto;margin-right:0}
.site .logo{height:44px;max-width:120px;object-fit:contain;vertical-align:middle;margin-right:10px}
.site figure{margin:0;background:#fff;border-radius:18px;overflow:hidden}
.site figure img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}
.site figcaption{padding:12px 16px;font-weight:700}
.shop .banner,.restaurant .banner{text-align:center}
.shop .banner *,.restaurant .banner *{margin-left:auto;margin-right:auto}
.clinic .banner,.school .banner{background:var(--main)}
.clinic .banner::after,.school .banner::after{border-color:var(--ink)}
.clinic .cta,.school .cta{background:var(--ink)}
`;
const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const lines = s => String(s || "").split("\n").filter(x => x.trim());
const go = p => `onclick="this.closest('.site').dataset.page='${p}'"`;


// ---------------------------------------------------------------------------
// NEW (v2). Everything below is added on top of the original six templates.
// The original templates render exactly as before unless a customer turns on
// one of the new options (extra page, colour, font, corners, WhatsApp...).
// ---------------------------------------------------------------------------

// Google Fonts used by the new designs and the "Font style" option.
export const fontsUrl = "https://fonts.googleapis.com/css2?family=Manrope:wght@400;700&family=Sora:wght@600;700&family=Inter:wght@400;500;600;700;800&family=Source+Serif+4:opsz,wght@8..60,500;8..60,600&family=Instrument+Serif&family=Cormorant+Garamond:wght@500;600&family=Jost:wght@400;500;600&family=Anton&family=Archivo:wght@400;600;800&family=Archivo+Black&family=Marcellus&family=Mulish:wght@400;600;700&family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600&family=Rubik:wght@400;500;700&family=Playfair+Display:ital,wght@0,500;0,600;1,500&family=Mukta:wght@400;600;700&family=Tiro+Devanagari+Hindi&display=swap";

// The new designs. family: ca = CA & tax firm, fa = clothing brand, hw = hardware store, lw = law firm, nw = newspaper.
export const designs = {
  "ca-ledger":   {family:"ca", name:"Ledger",     note:"Classic, trustworthy"},
  "ca-clarity":  {family:"ca", name:"Clarity",    note:"Clean and modern"},
  "ca-advisory": {family:"ca", name:"Advisory",   note:"Dark, corporate"},
  "fa-atelier":  {family:"fa", name:"Atelier",    note:"Minimal, premium"},
  "fa-street":   {family:"fa", name:"Drop",       note:"Bold streetwear"},
  "fa-handloom": {family:"fa", name:"Handloom",   note:"Ethnic, festive"},
  "hw-workshop": {family:"hw", name:"Workshop",   note:"Bold, industrial"},
  "hw-prosupply":{family:"hw", name:"Pro Supply", note:"Trade and B2B"},
  "hw-toolbox":  {family:"hw", name:"Toolbox",    note:"Friendly local store"},
  "lw-chambers": {family:"lw", name:"Chambers",   note:"Classic, ivory and gold"},
  "lw-counsel":  {family:"lw", name:"Counsel",    note:"Modern corporate"},
  "lw-noir":     {family:"lw", name:"Noir",       note:"Dark, premium"},
  "nw-broadsheet":{family:"nw", name:"Broadsheet", note:"Classic front page"},
  "nw-daily":    {family:"nw", name:"Daily",      note:"Modern digital news"},
  "nw-local":    {family:"nw", name:"Local",      note:"Town and community paper"},
  "tm-mandir":   {family:"tm", name:"Mandir",     note:"Saffron and gold, English and Hindi"},
  "gs-gauseva":  {family:"gs", name:"Gau Seva",   note:"Green and earthy, English and Hindi"}
};

// Choices shown in the editor's simple "Style" panel.
export const styleChoices = {
  colors: ["#2f5bea","#0b8a72","#d12e6a","#d9480f","#6741d9","#a5773f","#111111","#e11d2a"],
  fonts: [["","Design default"],["modern","Modern"],["elegant","Elegant"],["bold","Bold"],["friendly","Friendly"]],
  corners: [["","Design default"],["sharp","Sharp"],["soft","Soft"],["round","Round"]],
  extraKinds: [["steps","How it works (steps)"],["pricing","Prices / packages"],["team","Our team"],["reviews","Customer reviews"],["brands","Brands / clients"]]
};

const PAGES = ["home","about","services","gallery","extra","contact"];
const v2Css = `
.site[data-page=extra] .extra,.site[data-page=home] .extra{display:block}
.site[data-page=extra] [data-go=extra]{background:var(--main);color:#fff}
.site .ann,.psite .ann{text-align:center;font-size:14px;font-weight:600;padding:9px 5%;background:var(--main,var(--acc));color:#fff}
.psite .ann{background:var(--acc);color:var(--on)}
.site .wa,.psite .wa{position:sticky;bottom:18px;align-self:flex-end;margin:-74px 18px 18px auto;width:56px;height:56px;border-radius:50%;background:#25d366;display:grid;place-items:center;z-index:9;box-shadow:0 6px 20px #0004}
.site .wa svg,.psite .wa svg{width:30px;height:30px}
.site footer .soc{display:inline-flex;gap:14px;margin-left:16px}
.site footer a{color:inherit}
.site .ext-price{font:700 28px Sora,system-ui,sans-serif;margin:6px 0}
.site .ext-ul{margin:8px 0 0;padding-left:18px;line-height:1.7}
:is(.site,.psite).f-modern{--fd:Inter,system-ui,sans-serif;--fb:Inter,system-ui,sans-serif;--fw:800;--ls:-.03em}
:is(.site,.psite).f-elegant{--fd:"Cormorant Garamond",Georgia,serif;--fb:Jost,system-ui,sans-serif;--fw:600;--ls:0}
:is(.site,.psite).f-bold{--fd:"Barlow Condensed",Impact,sans-serif;--fb:Barlow,system-ui,sans-serif;--fw:700;--ls:0}
:is(.site,.psite).f-friendly{--fd:Rubik,system-ui,sans-serif;--fb:Rubik,system-ui,sans-serif;--fw:700;--ls:-.01em}
.site:is(.f-modern,.f-elegant,.f-bold,.f-friendly){font-family:var(--fb)}
.site:is(.f-modern,.f-elegant,.f-bold,.f-friendly) :is(h2,h3,.brand,.ext-price){font-family:var(--fd);letter-spacing:var(--ls)}
.site.f-bold :is(h2,.brand){text-transform:uppercase}
.site.r-sharp :is(.card,.banner,.tile,figure,details,.cta,nav button){border-radius:2px}
.site.r-soft :is(.card,.banner,.tile,figure,details){border-radius:10px}
.site.r-round :is(.card,.banner,.tile,figure,details){border-radius:32px}
:is(.site,.psite).r-sharp{--r:2px;--rb:2px}
:is(.site,.psite).r-soft{--r:10px;--rb:10px}
:is(.site,.psite).r-round{--r:30px;--rb:99px}

/* ---------- shared layout of the nine new designs ---------- */
.psite{--r:14px;--rb:99px;--fw:700;--ls:-.01em;--on:#fff;--card:#fff;--line:#0000001a;--mut:currentColor;font-family:var(--fb);background:var(--bg);color:var(--ink);min-height:100vh;display:flex;flex-direction:column;container-type:inline-size;font-size:16px;line-height:1.6;text-align:left}
.psite *{box-sizing:border-box;min-width:0}
.psite :is(h1,h2,h3){font-family:var(--fd);margin:0;line-height:1.08;font-weight:var(--fw);letter-spacing:var(--ls)}
.psite h1{font-size:clamp(38px,6.6cqw,84px)}
.psite h2{font-size:clamp(30px,4.6cqw,54px);max-width:22ch}
.psite h3{font-size:20px;line-height:1.25}
.psite p{margin:0;max-width:62ch;white-space:pre-line}
.psite button{font:inherit;cursor:pointer;color:inherit}
.psite svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.psite .in{max-width:1180px;margin:0 auto}
.psite nav{position:sticky;top:0;z-index:8;display:flex;align-items:center;flex-wrap:wrap;gap:4px;padding:14px 5%;background:var(--navbg,var(--bg));color:var(--navink,var(--ink));border-bottom:1px solid var(--line)}
.psite .brand{font-family:var(--fd);font-weight:var(--fw);letter-spacing:var(--ls);font-size:23px;margin-right:auto;display:flex;align-items:center;gap:10px;line-height:1.1}
.psite .logo{height:40px;max-width:120px;object-fit:contain}
.psite .lnk{border:0;background:none;padding:9px 13px;border-radius:var(--rb);opacity:.72;font-weight:500}
.psite .lnk:hover{opacity:1}
${PAGES.map(p => `.psite[data-page=${p}] .lnk[data-go=${p}]`).join(",")}{opacity:1;background:var(--acc);color:var(--on)}
.psite .navcta{margin-left:8px;border:0;border-radius:var(--rb);padding:10px 18px;font-weight:700;background:var(--ink);color:var(--bg)}
.psite .page{display:none;padding:clamp(52px,8cqw,104px) 5%}
.psite[data-page=home] .page,${PAGES.map(p => `.psite[data-page=${p}] .page.${p}`).join(",")}{display:block}
.psite:not([data-page=home]) .page{min-height:60vh}
.psite .page.alt{background:var(--alt,transparent)}
.psite .btn{border:0;border-radius:var(--rb);padding:15px 28px;font-weight:700;background:var(--acc);color:var(--on);display:inline-flex;align-items:center;gap:10px;text-decoration:none;font-size:16px}
.psite .btn.ghost{background:none;color:inherit;box-shadow:inset 0 0 0 1.5px currentColor}
.psite .btn svg{width:18px;height:18px}
.psite .btns{display:flex;flex-wrap:wrap;gap:12px;margin-top:30px}
.psite .page.home.hero{padding-top:clamp(40px,6cqw,80px);padding-bottom:clamp(40px,6cqw,80px)}
.psite .hero .in{display:grid;grid-template-columns:minmax(0,1.08fr) minmax(0,.92fr);gap:clamp(28px,5cqw,72px);align-items:center}
.psite .hero .in.sti{display:block}
.psite .hero p{font-size:clamp(17px,1.7cqw,20px);margin-top:20px;opacity:.86}
.psite .art{position:relative;min-height:clamp(320px,42cqw,520px);border-radius:var(--r);overflow:hidden;background:var(--sub);display:grid;place-items:center}
.psite .art>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.psite .open{display:none;align-items:center;gap:8px;font-weight:600;font-size:14px;margin-bottom:18px}
.psite .open svg{width:18px;height:18px}
.psite .tick{overflow:hidden;white-space:nowrap;padding:16px 0;border-block:1px solid var(--line);background:var(--tickbg,transparent);color:var(--tickink,inherit)}
.psite .tick>div{display:inline-flex;animation:tick 38s linear infinite}
.psite .tick span{padding:0 28px;font-weight:600;display:inline-flex;align-items:center;gap:28px}
.psite .tick span::after{content:"";width:7px;height:7px;border-radius:50%;background:var(--acc)}
@keyframes tick{to{transform:translateX(-50%)}}
.psite .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:28px;margin-top:clamp(40px,6cqw,72px);padding-top:32px;border-top:1px solid var(--line)}
.psite .stat b{display:block;font-family:var(--fd);font-weight:var(--fw);letter-spacing:var(--ls);font-size:clamp(30px,4cqw,46px);line-height:1.05;color:var(--statink,inherit)}
.psite .stat span{display:block;margin-top:6px;opacity:.75}
.psite .sh{display:flex;justify-content:space-between;align-items:end;gap:18px 40px;flex-wrap:wrap;margin-bottom:clamp(28px,4cqw,48px)}
.psite .sh p{opacity:.8}
.psite .split{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:clamp(24px,5cqw,72px);align-items:start}
.psite .split p{font-size:18px}
.psite .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:18px}
.psite .c{background:var(--card);border-radius:var(--r);padding:28px;border:1px solid var(--line)}
.psite .c p{margin-top:8px;opacity:.78}
.psite .ic{width:52px;height:52px;display:grid;place-items:center;border-radius:calc(var(--r)*.7);background:var(--icbg,transparent);color:var(--icink,var(--acc));margin-bottom:20px}
.psite .ic svg{width:28px;height:28px}
.psite .why{margin-top:clamp(40px,6cqw,72px)}
.psite .why .c{background:none}
.psite .cards.pg{grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr))}
.psite .prod .ph{aspect-ratio:3/4;border-radius:var(--r);display:grid;place-items:center;overflow:hidden;position:relative}
.psite .prod .ph svg{width:30%;height:30%;stroke-width:1;opacity:.55}
.psite .prod .pi{display:flex;justify-content:space-between;gap:12px;align-items:baseline;padding:14px 2px 0}
.psite .prod h3{font-size:18px}
.psite .prod span{font-weight:600;white-space:nowrap}
.psite .gal{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:14px;grid-auto-flow:dense}
.psite .gal>*{margin:0;border-radius:var(--r);overflow:hidden;position:relative;aspect-ratio:4/3;display:flex;align-items:flex-end}
.psite .gal img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.psite .gal figcaption,.psite .gal .ph span{position:relative;margin:14px;padding:6px 12px;border-radius:var(--rb);background:var(--bg);color:var(--ink);font-weight:600;font-size:14px}
.psite .ph{background:var(--tone,var(--sub))}
.psite details{border-bottom:1px solid var(--line);padding:18px 0}
.psite summary{font-weight:700;cursor:pointer;font-size:18px}
.psite details p{margin-top:10px;opacity:.8}
.psite .faq{margin-top:clamp(40px,6cqw,72px);max-width:820px}
.psite .faq h3{font-size:clamp(22px,2.6cqw,30px);margin-bottom:8px}
.psite .steps{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:18px;counter-reset:s}
.psite .steps li{counter-increment:s;padding:26px;border-radius:var(--r);background:var(--card);border:1px solid var(--line)}
.psite .steps li::before{content:counter(s);display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--acc);color:var(--on);font-weight:700;margin-bottom:18px}
.psite .steps p{margin-top:8px;opacity:.78}
.psite .plans{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:18px;align-items:stretch}
.psite .plan{padding:30px;border-radius:var(--r);background:var(--card);border:1px solid var(--line);display:flex;flex-direction:column}
.psite .plan:nth-child(2){background:var(--ink);color:var(--bg);border-color:var(--ink)}
.psite .plan .pr{font-family:var(--fd);font-weight:var(--fw);font-size:clamp(32px,4cqw,44px);margin:12px 0 16px;line-height:1}
.psite .plan ul{list-style:none;margin:0 0 24px;padding:0;display:grid;gap:10px;flex:1}
.psite .plan li{display:flex;gap:10px}
.psite .plan li svg{width:20px;height:20px;flex:none;color:var(--acc);margin-top:3px}
.psite .team{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:18px}
.psite .person{text-align:left}
.psite .av{aspect-ratio:1;border-radius:var(--r);background:var(--sub);color:var(--acc);display:grid;place-items:center;font:var(--fw) clamp(40px,6cqw,64px) var(--fd);margin-bottom:14px;overflow:hidden}
.psite .person span{opacity:.75}
.psite .revs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:18px}
.psite .rev{padding:30px;border-radius:var(--r);background:var(--card);border:1px solid var(--line)}
.psite .rev blockquote{margin:0 0 20px;font-size:19px;line-height:1.5;font-family:var(--fd)}
.psite .rev blockquote::before{content:"“";display:block;font-size:64px;line-height:.6;color:var(--acc);margin-bottom:6px}
.psite .rev b{display:block}
.psite .brands{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:1px;background:var(--line);border:1px solid var(--line);border-radius:var(--r);overflow:hidden}
.psite .brands div{background:var(--bg);min-height:110px;display:grid;place-items:center;padding:16px;text-align:center;font:var(--fw) 20px var(--fd);letter-spacing:var(--ls);opacity:.8}
.psite .contact .split{align-items:stretch}
.psite .rows{display:grid;gap:4px;margin-top:26px}
.psite .crow{display:flex;gap:14px;align-items:flex-start;padding:14px 0;border-bottom:1px solid var(--line)}
.psite .crow svg{width:22px;height:22px;flex:none;color:var(--acc);margin-top:2px}
.psite .crow small{display:block;opacity:.65;font-size:13px}
.psite .hours{background:var(--ink);color:var(--bg);border-radius:var(--r);padding:clamp(26px,4cqw,44px)}
.psite .hours h3{margin-bottom:16px;font-size:24px}
.psite .hours p{opacity:.9;line-height:2}
.psite .band{background:var(--bandbg,var(--acc));color:var(--bandink,var(--on))}
.psite .band .in{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:24px}
.psite .band .btn{background:var(--bandink,var(--on));color:var(--bandbg,var(--acc))}
.psite footer{background:var(--fbg,var(--ink));color:var(--fink,var(--bg));padding:clamp(44px,6cqw,72px) 5% 26px;margin-top:auto}
.psite .fgrid{display:grid;grid-template-columns:minmax(0,1.4fr) repeat(auto-fit,minmax(150px,1fr));gap:32px}
.psite footer .brand{font-size:26px;margin-bottom:12px}
.psite footer h4{margin:0 0 12px;font-size:13px;opacity:.6;font-weight:600}
.psite footer .fl{display:grid;gap:6px;justify-items:start}
.psite footer .fl button,.psite footer a{background:none;border:0;padding:0;color:inherit;opacity:.85;text-decoration:none}
.psite footer p{opacity:.75;font-size:15px}
.psite .fbot{margin-top:40px;padding-top:20px;border-top:1px solid color-mix(in srgb,currentColor 18%,transparent);display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:space-between;font-size:13px;opacity:.7}
.psite .fbot p{font-size:13px;max-width:80ch}
@container (max-width:760px){
 .psite .hero .in,.psite .split{grid-template-columns:minmax(0,1fr)}
 .psite nav{gap:2px;padding:10px 4%}
 .psite .brand{flex:1 0 100%;margin-bottom:6px}
 .psite .lnk{padding:7px 10px;font-size:14px}
 .psite .navcta{display:none}
 .psite .fgrid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
 .psite .fgrid>:first-child{grid-column:1/-1}
}
@media (prefers-reduced-motion:reduce){.psite .tick>div{animation:none}}

/* hero art: CA due-date card */
.psite .due{position:relative;z-index:1;width:min(84%,380px);background:var(--card);color:var(--ink);border-radius:var(--r);padding:26px;box-shadow:0 24px 60px #0003}
.psite .due b{display:flex;align-items:center;gap:10px;font-family:var(--fd);font-size:20px;font-weight:var(--fw);margin-bottom:10px}
.psite .due b svg{width:22px;height:22px;color:var(--acc)}
.psite .due li{display:flex;justify-content:space-between;gap:12px;padding:11px 0;border-top:1px solid var(--line);font-size:15px}
.psite .due li span:last-child{font-weight:700;text-align:right}
.psite .due ul{list-style:none;margin:0;padding:0}
.psite .due small{display:block;margin-top:10px;opacity:.6;font-size:12px}
/* hero art: hardware icon grid */
.psite .tools{display:grid;grid-template-columns:1fr 1fr;gap:14px;width:min(86%,420px)}
.psite .tools div{aspect-ratio:1;border-radius:var(--r);display:grid;place-items:center;align-content:center;gap:10px;background:var(--toolbg,#ffffff14);color:var(--toolink,var(--acc));font-weight:700;font-size:14px;text-align:center;padding:10px}
.psite .tools svg{width:46%;height:46%;stroke-width:1.4}
/* hero art: fashion */
.psite .look{position:absolute;inset:0;display:grid;place-items:center}
.psite .look svg{width:34%;height:34%;stroke-width:.8;opacity:.6}
.psite .look span{position:absolute;left:20px;bottom:18px;font-weight:600;font-size:14px;padding:6px 12px;border-radius:var(--rb);background:var(--bg);color:var(--ink)}

/* ---------- CA: Ledger ---------- */
.ca-ledger{--bg:#f7f5f0;--ink:#10292e;--acc:#a5773f;--sub:#10292e;--card:#fff;--line:#10292e1f;--icbg:#a5773f1c;--fd:"Source Serif 4",Georgia,serif;--fb:Inter,system-ui,sans-serif;--fw:600;--ls:-.015em;--r:6px;--rb:6px;--alt:#efebe2}
.ca-ledger .art{background:radial-gradient(circle at 80% 15%,#a5773f55,transparent 45%),repeating-linear-gradient(0deg,#ffffff0d 0 1px,transparent 1px 34px),#10292e}
.ca-ledger .navcta{background:var(--ink)}
/* ---------- CA: Clarity ---------- */
.ca-clarity{--bg:#fff;--ink:#0b1b2b;--acc:#1f5eff;--sub:#1f5eff;--card:#f3f6fb;--line:#0b1b2b14;--icbg:#1f5eff14;--fd:Inter,system-ui,sans-serif;--fb:Inter,system-ui,sans-serif;--fw:800;--ls:-.035em;--r:22px;--alt:#f3f6fb}
.ca-clarity .art{background:radial-gradient(circle at 20% 20%,#6f9bff,transparent 55%),radial-gradient(circle at 90% 90%,#0b1b2b,transparent 60%),#1f5eff}
.ca-clarity .c{border:0}
.ca-clarity .hours{background:var(--acc);color:#fff}
.ca-clarity .band{--bandbg:#0b1b2b;--bandink:#fff}
/* ---------- CA: Advisory ---------- */
.ca-advisory{--bg:#111315;--ink:#ebe8e1;--acc:#e0573c;--sub:#1b1e21;--card:#181b1e;--line:#ffffff1c;--icbg:transparent;--fd:"Instrument Serif",Georgia,serif;--fb:Inter,system-ui,sans-serif;--fw:400;--ls:0;--r:4px;--rb:4px;--alt:#15181a}
.ca-advisory h1{font-size:clamp(44px,7.4cqw,96px)}
.ca-advisory .art{background:repeating-linear-gradient(90deg,#ffffff0a 0 1px,transparent 1px 60px),linear-gradient(160deg,#25292d,#111315)}
.ca-advisory .c{background:none;border-width:1px 0 0;border-radius:0;padding:26px 0}
.ca-advisory .ic{width:auto;height:auto;justify-content:start}
.ca-advisory .hours{background:#ebe8e1;color:#111315}
.ca-advisory .band{--bandbg:#ebe8e1;--bandink:#111315}
.ca-advisory footer{--fbg:#0b0c0d;--fink:#ebe8e1}

/* ---------- Fashion: Atelier ---------- */
.fa-atelier{--bg:#fff;--ink:#161616;--acc:#161616;--sub:#e7e1d8;--card:#fff;--line:#16161619;--fd:"Cormorant Garamond",Georgia,serif;--fb:Jost,system-ui,sans-serif;--fw:500;--ls:-.01em;--r:0px;--rb:0px;--alt:#f4f1ec}
.fa-atelier h1{font-size:clamp(46px,8cqw,112px);font-weight:500;line-height:.98}
.fa-atelier h2{font-size:clamp(36px,5.4cqw,66px)}
.fa-atelier .brand{font-size:28px;letter-spacing:.02em}
.fa-atelier .art{border-radius:999px 999px 0 0;background:linear-gradient(180deg,#efe9e0,#d6cbbb)}
.fa-atelier .prod:nth-child(4n+1) .ph{--tone:#ece6dd}.fa-atelier .prod:nth-child(4n+2) .ph{--tone:#d9d0c3}.fa-atelier .prod:nth-child(4n+3) .ph{--tone:#c9c2b8}.fa-atelier .prod:nth-child(4n) .ph{--tone:#e9e6e1}
.fa-atelier .gal>:nth-child(odd){--tone:#ece6dd}.fa-atelier .gal>:nth-child(even){--tone:#d9d0c3}
.fa-atelier .gal>:first-child{grid-row:span 2;aspect-ratio:auto}
.fa-atelier .hours{background:var(--alt);color:var(--ink)}
.fa-atelier .band{--bandbg:#161616;--bandink:#fff}
.fa-atelier .tick{font-family:var(--fd);font-size:20px;font-style:italic}
/* ---------- Fashion: Drop (streetwear) ---------- */
.fa-street{--bg:#0d0d0d;--ink:#f3efe6;--acc:#ff4d1a;--on:#0d0d0d;--sub:#1a1a1a;--card:#161616;--line:#ffffff1f;--fd:Anton,Impact,sans-serif;--fb:Archivo,system-ui,sans-serif;--fw:400;--ls:.005em;--r:0px;--rb:0px;--tickbg:#ff4d1a;--tickink:#0d0d0d;--alt:#141414}
.fa-street :is(h1,h2,.brand){text-transform:uppercase}
.fa-street h1{font-size:clamp(60px,11.5cqw,170px);line-height:.88}
.fa-street h2{font-size:clamp(42px,7cqw,96px);line-height:.92}
.fa-street .tick{font:400 22px var(--fd);text-transform:uppercase;border:0}
.fa-street .tick span::after{background:#0d0d0d}
.fa-street .art{background:repeating-linear-gradient(-55deg,#ff4d1a 0 22px,#0d0d0d 22px 44px)}
.fa-street .look span{background:#0d0d0d;color:#f3efe6;font-family:var(--fd);text-transform:uppercase;font-weight:400;font-size:18px}
.fa-street .look svg{color:#f3efe6;opacity:.95;stroke-width:1.1;filter:drop-shadow(0 0 0 #000)}
.fa-street .prod:nth-child(odd) .ph{--tone:#1e1e1e}.fa-street .prod:nth-child(even) .ph{--tone:#2a2a2a}
.fa-street .prod .ph{aspect-ratio:1}
.fa-street .prod span{color:var(--acc)}
.fa-street .gal>:nth-child(3n+1){--tone:#ff4d1a;color:#0d0d0d}.fa-street .gal>:nth-child(3n+2){--tone:#1e1e1e}.fa-street .gal>:nth-child(3n){--tone:#2c2c2c}
.fa-street .stat b{color:var(--acc)}
.fa-street .hours{background:var(--acc);color:#0d0d0d}
.fa-street .band{--bandbg:#f3efe6;--bandink:#0d0d0d}
.fa-street footer{--fbg:#000;--fink:#f3efe6}
.fa-street .plan:nth-child(2){background:var(--acc);color:#0d0d0d}
/* ---------- Fashion: Handloom ---------- */
.fa-handloom{--bg:#f4eee3;--ink:#1f2552;--acc:#b4432f;--sub:#1f2552;--card:#fffaf2;--line:#1f255222;--icbg:#b4432f17;--fd:Marcellus,Georgia,serif;--fb:Mulish,system-ui,sans-serif;--fw:400;--ls:0;--r:6px;--rb:99px;--alt:#ece3d3}
.fa-handloom nav{border-bottom:0;box-shadow:0 6px 0 -0px #0000}
.fa-handloom nav::after{content:"";position:absolute;left:0;right:0;bottom:-8px;height:8px;background:repeating-linear-gradient(90deg,#b4432f 0 14px,#1f2552 14px 28px,#d9a441 28px 42px)}
.fa-handloom .art{background:radial-gradient(circle,#d9a441 0 3px,transparent 4px) 0 0/34px 34px,radial-gradient(circle,#b4432f 0 6px,transparent 7px) 17px 17px/34px 34px,#1f2552}
.fa-handloom .look svg{color:#f4eee3;opacity:.95}
.fa-handloom .look::before{content:"";position:absolute;width:62%;aspect-ratio:1;border-radius:50%;background:#1f2552;box-shadow:0 0 0 10px #f4eee3,0 0 0 18px #b4432f}
.fa-handloom .look svg{position:relative}
.fa-handloom .prod:nth-child(3n+1) .ph{--tone:#1f2552;color:#f4eee3}.fa-handloom .prod:nth-child(3n+2) .ph{--tone:#b4432f;color:#f4eee3}.fa-handloom .prod:nth-child(3n) .ph{--tone:#d9a441;color:#1f2552}
.fa-handloom .prod .ph{background:radial-gradient(circle,#ffffff2a 0 2px,transparent 3px) 0 0/22px 22px,var(--tone)}
.fa-handloom .gal>:nth-child(3n+1){--tone:#1f2552}.fa-handloom .gal>:nth-child(3n+2){--tone:#b4432f}.fa-handloom .gal>:nth-child(3n){--tone:#d9a441}
.fa-handloom .band{--bandbg:#1f2552;--bandink:#f4eee3}
.fa-handloom .tick{background:#1f2552;color:#f4eee3;border:0}

/* ---------- Hardware: Workshop ---------- */
.hw-workshop{--bg:#f3f0e8;--ink:#141414;--acc:#ffc400;--on:#141414;--sub:#141414;--card:#fff;--line:#14141422;--icbg:#ffc400;--icink:#141414;--fd:"Archivo Black",Impact,sans-serif;--fb:Archivo,system-ui,sans-serif;--fw:400;--ls:-.01em;--r:6px;--rb:6px;--alt:#ebe6da}
.hw-workshop :is(h1,h2){text-transform:uppercase}
.hw-workshop nav{background:#141414;color:#fff;border:0}
.hw-workshop nav::after{content:"";position:absolute;left:0;right:0;bottom:-10px;height:10px;background:repeating-linear-gradient(-45deg,#ffc400 0 14px,#141414 14px 28px)}
.hw-workshop .navcta{background:#ffc400;color:#141414}
.hw-workshop .page.hero{background:#ffc400}
.hw-workshop .hero .btn{background:#141414;color:#ffc400}
.hw-workshop .hero .stats{border-color:#14141433}
.hw-workshop .art{--toolbg:#232323;--toolink:#ffc400;background:#141414}
.hw-workshop .tick{background:#141414;color:#fff;border:0}
.hw-workshop .hours{background:#ffc400;color:#141414}
.hw-workshop .band{--bandbg:#141414;--bandink:#ffc400}
/* ---------- Hardware: Pro Supply ---------- */
.hw-prosupply{--bg:#eef0f3;--ink:#17212b;--acc:#f26a1b;--sub:#17212b;--card:#fff;--line:#17212b1c;--icbg:#f26a1b16;--fd:"Barlow Condensed",Impact,sans-serif;--fb:Barlow,system-ui,sans-serif;--fw:700;--ls:0;--r:4px;--rb:4px;--alt:#e4e8ee}
.hw-prosupply :is(h1,h2,.brand){text-transform:uppercase}
.hw-prosupply h1{font-size:clamp(46px,7.6cqw,100px);line-height:.95}
.hw-prosupply .page.hero{background:linear-gradient(90deg,#17212bf2,#17212bcc),repeating-linear-gradient(0deg,#ffffff10 0 1px,transparent 1px 40px),repeating-linear-gradient(90deg,#ffffff10 0 1px,transparent 1px 40px),#17212b;color:#fff;--line:#ffffff24}
.hw-prosupply .art{--toolbg:#ffffff10;--toolink:#f26a1b;background:none;border:1px solid #ffffff24}
.hw-prosupply .c{border-left:4px solid var(--acc)}
.hw-prosupply .band{--bandbg:#f26a1b;--bandink:#fff}
.hw-prosupply .tick{background:#fff}
/* ---------- Hardware: Toolbox ---------- */
.hw-toolbox{--bg:#fffaf3;--ink:#2a1d17;--acc:#d62828;--sub:#ffe3d8;--card:#fff;--line:#2a1d171a;--icbg:#d6282814;--fd:Rubik,system-ui,sans-serif;--fb:Rubik,system-ui,sans-serif;--fw:700;--ls:-.02em;--r:24px;--alt:#fff1e6}
.hw-toolbox .open{display:inline-flex;background:#e8f6ec;color:#17693a;padding:7px 14px;border-radius:99px}
.hw-toolbox .art{--toolbg:#fff;--toolink:#d62828;background:radial-gradient(circle at 70% 20%,#ffc8b5,transparent 50%),#ffe3d8}
.hw-toolbox .tools div{box-shadow:0 10px 30px #d6282818;color:#2a1d17}
.hw-toolbox .tools svg{color:#d62828}
.hw-toolbox .band{--bandbg:#2a1d17;--bandink:#fff}

/* ---------- v3: shared extras (tagline, about photo, people photos, disclaimer) ---------- */
.psite{position:relative}
.psite .eyebrow{display:inline-block;font-size:13px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--acc);margin-bottom:18px}
.psite .aimg{display:block;width:100%;max-width:440px;aspect-ratio:4/5;object-fit:cover;border-radius:var(--r);margin-top:28px}
.psite .av img{width:100%;height:100%;object-fit:cover}
.psite .ftag{font-style:italic;margin:-6px 0 10px}
.psite .crow a{color:inherit;text-decoration:none;border-bottom:1px solid color-mix(in srgb,currentColor 30%,transparent)}
.psite .disc{position:absolute;inset:0;z-index:20;background:color-mix(in srgb,#000 62%,transparent);padding:6vh 5%}
.psite .disc .dbox{position:sticky;top:6vh;max-width:620px;margin:0 auto;background:var(--card);color:var(--ink);border-radius:var(--r);padding:clamp(24px,4cqw,40px);box-shadow:0 30px 80px #0006;border-top:4px solid var(--acc)}
.psite .disc h3{font-size:26px;margin-bottom:14px}
.psite .disc p{font-size:15px;opacity:.85;max-height:46vh;overflow:auto}
.psite .disc .btn{margin-top:22px}

/* hero art: law firm seal card */
.psite .seal{position:relative;z-index:1;width:min(84%,390px);background:var(--card);color:var(--ink);border-radius:var(--r);padding:30px 28px 22px;box-shadow:0 30px 70px #0004;text-align:center}
.psite .seal .mono{width:84px;height:84px;margin:0 auto 16px;border-radius:50%;display:grid;place-items:center;font:var(--fw) 32px/1 var(--fd);letter-spacing:.04em;color:var(--acc);box-shadow:inset 0 0 0 1.5px var(--acc),inset 0 0 0 6px var(--card),inset 0 0 0 7px color-mix(in srgb,var(--acc) 45%,transparent)}
.psite .seal .mono img{width:70%;height:70%;object-fit:contain}
.psite .seal>b{display:block;font:var(--fw) 22px/1.2 var(--fd);letter-spacing:var(--ls)}
.psite .seal>em{display:block;margin-top:6px;font-size:14px;opacity:.7}
.psite .seal ul{list-style:none;margin:20px 0 0;padding:0;text-align:left}
.psite .seal li{display:flex;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--line);font-size:15px;font-weight:500}
.psite .seal li svg{width:20px;height:20px;flex:none;color:var(--acc)}
.psite .art.img .seal{position:absolute;left:18px;bottom:18px;width:min(70%,300px);padding:18px;text-align:left;display:flex;align-items:center;gap:14px}
.psite .art.img .seal .mono{width:54px;height:54px;margin:0;font-size:20px;flex:none}
.psite .art.img .seal>b{font-size:17px}
.psite .art.img .seal ul,.psite .art.img .seal>em{display:none}
.psite .adv .av{aspect-ratio:4/5}
.psite .adv h3{margin-top:4px}
/* long names and 6 pages: drop the top-right button when the menu gets tight (the home page has the same button) */
@container (max-width:1240px){.psite .navcta{display:none}}

/* ---------- Law: Chambers (classic, ivory and gold) ---------- */
.lw-chambers{--bg:#f8f5ee;--ink:#14213d;--acc:#b08d57;--on:#14213d;--sub:#14213d;--card:#fffdf8;--line:#14213d1c;--icbg:#b08d571f;--fd:"Cormorant Garamond",Georgia,serif;--fb:Jost,system-ui,sans-serif;--fw:600;--ls:0;--r:2px;--rb:2px;--alt:#f1ebdf}
.lw-chambers h1{font-size:clamp(44px,7cqw,92px);line-height:1}
.lw-chambers h2{font-size:clamp(34px,5cqw,62px)}
.lw-chambers nav{background:var(--ink);color:#f8f5ee;border-bottom:1px solid var(--acc)}
.lw-chambers .brand{text-transform:uppercase;letter-spacing:.06em;font-size:20px}
.lw-chambers .navcta{background:var(--acc);color:var(--on)}
.lw-chambers .art{background:radial-gradient(circle at 50% 42%,color-mix(in srgb,var(--acc) 22%,transparent),transparent 58%),repeating-linear-gradient(90deg,#ffffff08 0 1px,transparent 1px 46px),var(--ink)}
.lw-chambers .seal{background:#fffdf8}
.lw-chambers .c{border-top:2px solid var(--acc)}
.lw-chambers .stat b{color:var(--acc)}
.lw-chambers .tick{background:var(--ink);color:#f8f5ee;border:0;font:italic 500 20px var(--fd)}
.lw-chambers .hours{background:var(--ink);color:#f8f5ee}
.lw-chambers .band{--bandbg:var(--ink);--bandink:#f8f5ee}
.lw-chambers .band .btn{background:var(--acc);color:var(--on)}
.lw-chambers footer{--fbg:#0e182d;--fink:#f8f5ee}
.lw-chambers .steps li::before{background:none;color:var(--acc);box-shadow:inset 0 0 0 1.5px var(--acc);font:600 22px var(--fd)}
/* ---------- Law: Counsel (modern corporate) ---------- */
.lw-counsel{--bg:#fff;--ink:#0f1c2e;--acc:#0e5e4f;--on:#fff;--sub:#0e5e4f;--card:#f4f7f6;--line:#0f1c2e17;--icbg:#0e5e4f14;--fd:"Source Serif 4",Georgia,serif;--fb:Inter,system-ui,sans-serif;--fw:600;--ls:-.02em;--r:14px;--rb:10px;--alt:#f4f7f6}
.lw-counsel .art{background:radial-gradient(circle at 85% 10%,#3fae95,transparent 50%),linear-gradient(150deg,#0e5e4f,#0f1c2e)}
.lw-counsel .c{border:0}
.lw-counsel .tick{border:0;background:#0f1c2e;color:#fff}
.lw-counsel .hours{background:var(--acc);color:#fff}
.lw-counsel .band{--bandbg:#0f1c2e;--bandink:#fff}
.lw-counsel .navcta{background:var(--acc);color:#fff}
/* ---------- Law: Noir (dark, premium) ---------- */
.lw-noir{--bg:#0e0e10;--ink:#ece6da;--acc:#c9a45c;--on:#0e0e10;--sub:#17171a;--card:#151518;--line:#ffffff1a;--icbg:transparent;--fd:"Playfair Display",Georgia,serif;--fb:Inter,system-ui,sans-serif;--fw:500;--ls:-.01em;--r:0px;--rb:0px;--alt:#121215}
.lw-noir h1{font-size:clamp(44px,7.2cqw,96px);line-height:1.02}
.lw-noir h1::first-line{font-style:italic}
.lw-noir .art{background:repeating-linear-gradient(-45deg,#c9a45c12 0 1px,transparent 1px 22px),radial-gradient(circle at 50% 40%,#2a2418,#0e0e10 70%)}
.lw-noir .seal{background:#151518;border:1px solid color-mix(in srgb,var(--acc) 35%,transparent)}
.lw-noir .c{background:none;border-width:1px 0 0;border-color:#c9a45c55;border-radius:0;padding:26px 0}
.lw-noir .ic{width:auto;height:auto;justify-content:start}
.lw-noir .stat b{color:var(--acc)}
.lw-noir .navcta{background:var(--acc);color:var(--on)}
.lw-noir .tick{border-color:#c9a45c44;font:italic 500 19px var(--fd)}
.lw-noir .hours{background:#ece6da;color:#0e0e10}
.lw-noir .band{--bandbg:#c9a45c;--bandink:#0e0e10}
.lw-noir footer{--fbg:#08080a;--fink:#ece6da}
.lw-noir .plan:nth-child(2){background:var(--acc);color:#0e0e10}

/* ---------- Newspaper: shared ---------- */
.psite .nwfront{padding-top:clamp(22px,3cqw,36px)}
.psite .mast{text-align:center;border-bottom:3px double var(--ink);padding-bottom:14px}
.psite .mtop{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:13px;opacity:.7;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:6px}
.psite .mname{font-family:var(--fm,var(--fd));font-size:clamp(40px,8.4cqw,96px);line-height:1;letter-spacing:-.01em;margin:10px 0 6px}
.psite .mlogo{height:clamp(44px,7cqw,80px);vertical-align:middle;margin-right:14px}
.psite .secs{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 18px;padding:10px 0;border-bottom:1px solid var(--ink);font-weight:600;font-size:15px}
.psite .secs button{border:0;background:none;padding:4px 0}
.psite .secs button:hover{color:var(--acc)}
.psite.nw .tick{display:flex;align-items:center;padding:0;border:0;background:var(--acc);color:var(--on)}
.psite.nw .tick b{flex:none;padding:11px 16px;background:var(--ink);color:var(--bg);font-size:14px;position:relative;z-index:1}
.psite.nw .tick>div{padding:11px 0;flex:none}
.psite.nw .tick span::after{background:currentColor}
.psite .front{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:clamp(20px,3cqw,36px);padding:clamp(20px,3cqw,32px) 0;border-bottom:1px solid var(--line)}
.psite .lead h2{font-size:clamp(30px,4.4cqw,52px);max-width:none;margin:12px 0 10px}
.psite .lead p{font:clamp(17px,1.6cqw,19px)/1.55 var(--fs,var(--fb));opacity:.8}
.psite .story-art{display:block;width:100%;aspect-ratio:16/9;border-radius:var(--r);object-fit:cover;background:var(--sub)}
.psite .kick{display:block;color:var(--acc);font-weight:700;font-size:13px;letter-spacing:.02em;margin-top:12px}
.psite .side article{padding-bottom:16px;margin-bottom:16px;border-bottom:1px solid var(--line)}
.psite .side article:last-child{border:0;margin:0}
.psite .side h3,.psite .sgrid h3{font-size:clamp(19px,1.9cqw,22px);margin:4px 0 6px}
.psite .side p,.psite .sgrid p{font:15px/1.5 var(--fs,var(--fb));opacity:.75}
.psite .sgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,240px),1fr));gap:clamp(18px,2.4cqw,28px);padding-top:clamp(20px,3cqw,32px)}
.psite .sgrid .kick{margin-top:10px}
.psite .secblock{margin-bottom:clamp(30px,5cqw,56px)}
.psite .secblock>h3{font-size:clamp(22px,2.6cqw,30px);padding-bottom:10px;border-bottom:2px solid var(--ink)}
@container (max-width:760px){.psite .front{grid-template-columns:minmax(0,1fr)}}
/* ---------- Newspaper: Broadsheet ---------- */
.nw-broadsheet{--bg:#fff;--ink:#111;--acc:#c8102e;--sub:#ececec;--card:#fff;--line:#11111a1f;--fd:"Source Serif 4",Georgia,serif;--fm:"Playfair Display",Georgia,serif;--fs:"Source Serif 4",Georgia,serif;--fb:Inter,system-ui,sans-serif;--fw:600;--ls:-.01em;--r:2px;--rb:2px;--alt:#f6f5f2}
.nw-broadsheet .mname{font-weight:600}
.nw-broadsheet nav{border-bottom:1px solid #111}
.nw-broadsheet .band{--bandbg:#111;--bandink:#fff}
.nw-broadsheet .band .btn{background:var(--acc);color:var(--on)}
.nw-broadsheet .hours{background:#111;color:#fff}
.nw-broadsheet footer{--fbg:#111;--fink:#fff}
/* ---------- Newspaper: Daily ---------- */
.nw-daily{--bg:#f4f6fa;--ink:#0b1424;--acc:#0057ff;--sub:#dfe5ef;--card:#fff;--line:#0b142417;--fd:Inter,system-ui,sans-serif;--fb:Inter,system-ui,sans-serif;--fw:800;--ls:-.03em;--r:12px;--rb:10px;--alt:#fff}
.nw-daily .mast{text-align:left;border-bottom:0;padding-bottom:6px}
.nw-daily .mtop{border:0}
.nw-daily .mname{font-size:clamp(34px,5.4cqw,60px);letter-spacing:-.04em}
.nw-daily .secs{justify-content:flex-start;border:0;gap:8px}
.nw-daily .secs button{background:#fff;border-radius:99px;padding:7px 14px;border:1px solid var(--line)}
.nw-daily .front{background:#fff;border-radius:var(--r);padding:clamp(18px,2.4cqw,28px);border:0;margin-top:14px}
.nw-daily .sgrid>article{background:#fff;border-radius:var(--r);padding:14px}
.nw-daily .band{--bandbg:#0b1424;--bandink:#fff}
/* ---------- Newspaper: Local ---------- */
.nw-local{--bg:#fbf6ee;--ink:#2a1d12;--acc:#b3541e;--sub:#efe3d1;--card:#fffaf2;--line:#2a1d1222;--fd:"Source Serif 4",Georgia,serif;--fm:Marcellus,Georgia,serif;--fs:"Source Serif 4",Georgia,serif;--fb:Mulish,system-ui,sans-serif;--fw:600;--ls:0;--r:8px;--rb:99px;--alt:#f4ebdd}
.nw-local .mname{font-weight:400}
.nw-local .mast{border-bottom:2px solid var(--acc)}
.nw-local .secs{border-bottom:0}
.nw-local .secs button{color:var(--acc)}
.nw-local .band{--bandbg:#2a1d12;--bandink:#fbf6ee}
.nw-local .hours{background:var(--acc);color:#fff}

/* ---------- v3: rows with their own photo (products, categories, stories) ---------- */
.psite .prod .ph>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.psite .prod .ptag{position:absolute;top:12px;left:12px;font-style:normal;font-size:12px;font-weight:700;padding:4px 10px;border-radius:var(--rb);background:var(--bg);color:var(--ink)}
.psite .prod .ptag.sale{background:var(--acc);color:var(--on)}
.psite .prod.out .ph>img,.psite .prod.out .ph>svg{opacity:.45;filter:grayscale(1)}
.psite .prod .pi s{opacity:.5;font-weight:400;margin-right:4px}
.psite .prod .pnote{font-size:14px;opacity:.7;margin-top:4px}
.psite .prod .order{display:inline-flex;margin-top:10px;font-size:14px;font-weight:700;color:inherit;text-decoration:none;border-bottom:2px solid var(--acc);padding-bottom:2px}
.psite .c.hasimg{padding:0;overflow:hidden}
.psite .c.hasimg>:not(img){margin-inline:24px}
.psite .c.hasimg>p{margin-bottom:24px}
.psite .cimg{display:block;width:100%;aspect-ratio:4/3;object-fit:cover;margin-bottom:18px}
`;

// ---------------------------------------------------------------------------
// v4: Temple (tm) and Gaushala (gs) designs. Eight pages each, English and Hindi:
// every text box has a Hindi twin (key + "Hi"); visitors switch with the language button.
// ---------------------------------------------------------------------------
const DEV_PAGES = {
  tm: ["home","about","darshan","seva","events","gallery","donate","contact"],
  gs: ["home","about","cows","seva","gallery","visit","donate","contact"]
};
const DEV_MENU = {
  tm: {home:["Home","होम"], about:["About","परिचय"], darshan:["Darshan","दर्शन"], seva:["Seva & Puja","सेवा व पूजा"], events:["Festivals","उत्सव"], gallery:["Gallery","गैलरी"], donate:["Donate","दान"], contact:["Contact","संपर्क"]},
  gs: {home:["Home","होम"], about:["About","परिचय"], cows:["Our cows","हमारी गायें"], seva:["Gau Seva","गौ सेवा"], gallery:["Gallery","गैलरी"], visit:["Visit & volunteer","दर्शन व सेवादार"], donate:["Donate","दान"], contact:["Contact","संपर्क"]}
};
const DEV_UI = {
  lang:["हिंदी","English"], callNow:["Call now","कॉल करें"], waUs:["WhatsApp us","व्हाट्सऐप करें"], directions:["Open in Google Maps","गूगल मैप में खोलें"],
  donateNow:["Donate now","दान करें"], payUpi:["Pay with a UPI app","UPI ऐप से भुगतान करें"], copyUpi:["Copy UPI ID","UPI ID कॉपी करें"], copied:["Copied","कॉपी हो गया"],
  upiId:["UPI ID","UPI आईडी"], bank:["Bank transfer","बैंक ट्रांसफर"], scan:["Scan with any UPI app","किसी भी UPI ऐप से स्कैन करें"],
  book:["Book on WhatsApp","व्हाट्सऐप पर बुक करें"], callBook:["Call to book","बुकिंग के लिए कॉल करें"], sponsor:["Sponsor this cow","इस गाय की सेवा लें"],
  send:["Send on WhatsApp","व्हाट्सऐप पर भेजें"], sendMail:["Send by email","ईमेल से भेजें"], yourName:["Your name","आपका नाम"], phone:["Mobile number","मोबाइल नंबर"],
  help:["How would you like to help?","आप कैसे सेवा करना चाहेंगे?"], date:["Preferred date","पसंदीदा तारीख"], pages:["Pages","पृष्ठ"], contact:["Contact","संपर्क"], follow:["Follow","फ़ॉलो करें"],
  todayTimes:["Today's timings","आज का समय"], allTimes:["All timings","सभी समय"], upcoming:["Coming up","आगामी उत्सव"], allFest:["All festivals","सभी उत्सव"],
  meetCows:["Meet our cows","हमारी गायों से मिलें"], seeSeva:["Ways to serve","सेवा के तरीके"], address:["Address","पता"], hours:["Timings","समय"],
  helpOpts:["Feeding and cleaning, Medical camp, Festival seva, Office and accounts, Photography","चारा और सफ़ाई, चिकित्सा शिविर, उत्सव सेवा, कार्यालय और हिसाब, फ़ोटोग्राफ़ी"]
};
const DEV_ART = {
  tm: `<svg viewBox="0 0 400 320" aria-hidden="true"><circle cx="200" cy="120" r="92" fill="var(--gold)" opacity=".22"/><circle cx="200" cy="120" r="62" fill="var(--gold)" opacity=".28"/><path d="M200 34l10 26h-20z" fill="var(--main)"/><path d="M196 18h8v18h-8z" fill="var(--main)"/><path d="M204 20l22 7-22 7z" fill="var(--main)"/><path d="M150 150c10-40 30-70 50-90 20 20 40 50 50 90z" fill="var(--ink)"/><path d="M120 190c8-26 20-44 34-56h92c14 12 26 30 34 56z" fill="var(--ink)" opacity=".86"/><path d="M96 300V190h208v110z" fill="var(--ink)"/><path d="M178 300v-58a22 22 0 0 1 44 0v58z" fill="var(--gold)"/><path d="M120 214h24v30h-24zM256 214h24v30h-24z" fill="var(--gold)" opacity=".7"/><path d="M70 300h260v12H70z" fill="var(--main)"/><g fill="var(--gold)"><circle cx="130" cy="190" r="4"/><circle cx="160" cy="190" r="4"/><circle cx="240" cy="190" r="4"/><circle cx="270" cy="190" r="4"/></g></svg>`,
  gs: `<svg viewBox="0 0 400 320" aria-hidden="true"><circle cx="300" cy="80" r="44" fill="var(--gold)" opacity=".9"/><path d="M0 250c80-40 180-40 400-10v80H0z" fill="var(--main)" opacity=".35"/><path d="M0 275c120-30 240-20 400 5v40H0z" fill="var(--main)"/><g fill="var(--ink)"><path d="M120 176c0-26 22-40 60-40h70c22 0 36 12 40 30l14 4c10 3 14 12 10 20l-8 14c-4 6-12 8-20 4l-8-4c-6 16-16 26-30 30v44h-14v-40h-62v40h-14v-44c-24-8-38-26-38-58z"/><path d="M300 160l14-22 6 4-10 20zM312 168l24-12 3 6-22 12z"/><path d="M118 176c-12 6-16 22-12 40l6-2c-2-14 0-26 8-32z"/></g><circle cx="304" cy="176" r="3" fill="#fff"/><path d="M150 162h60" stroke="#fff" stroke-width="4" opacity=".25"/></svg>`
};
const DEV_CSS_PAGES = [...new Set([...DEV_PAGES.tm, ...DEV_PAGES.gs])];
const devCss = `
.dsite{--fd:Marcellus,"Tiro Devanagari Hindi",Georgia,serif;--fb:Mulish,Mukta,system-ui,sans-serif;--r:18px;font-family:var(--fb);background:var(--bg);color:var(--ink);min-height:100vh;display:flex;flex-direction:column;container-type:inline-size;font-size:16px;line-height:1.6}
.dsite.tm-mandir{--bg:#fff8ee;--soft:#fbecd6;--ink:#3a0f0b;--main:#b9461a;--gold:#d4a12a;--deep:#6e1a12}
.dsite.gs-gauseva{--bg:#f7f4e8;--soft:#e9efd9;--ink:#1d2a18;--main:#3f7a33;--gold:#e0a22b;--deep:#23431c;--fd:Rubik,Mukta,system-ui,sans-serif}
.dsite.f-modern{--fd:Inter,Mukta,system-ui,sans-serif}.dsite.f-elegant{--fd:"Cormorant Garamond","Tiro Devanagari Hindi",Georgia,serif}.dsite.f-bold{--fd:"Barlow Condensed",Mukta,Impact,sans-serif}.dsite.f-friendly{--fd:Rubik,Mukta,system-ui,sans-serif}
.dsite.r-sharp{--r:3px}.dsite.r-soft{--r:10px}.dsite.r-round{--r:28px}
.dsite *{box-sizing:border-box}
.dsite[data-lang=hi] .l-en,.dsite:not([data-lang=hi]) .l-hi{display:none}
.dsite :is(h1,h2,h3,.brand){font-family:var(--fd);font-weight:600;margin:0;line-height:1.15}
.dsite p{margin:0;white-space:pre-line}
.dsite button,.dsite input,.dsite select{font:inherit}
.dsite .ann{background:var(--deep);color:#fff;text-align:center;font-size:14px;font-weight:600;padding:8px 5%}
.dsite nav{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:4px;padding:12px 5%;background:var(--bg);box-shadow:0 1px 0 #0000001a}
.dsite .brand{display:flex;align-items:center;gap:10px;font-size:22px;margin-right:auto;color:var(--deep)}
.dsite .brand img{height:44px;max-width:120px;object-fit:contain}
.dsite .links{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none}
.dsite .links button{border:0;background:none;color:var(--ink);padding:8px 12px;border-radius:99px;cursor:pointer;white-space:nowrap;font-weight:600;font-size:15px}
.dsite .lang{border:1.5px solid var(--main);background:none;color:var(--main);padding:7px 12px;border-radius:99px;cursor:pointer;font-weight:700;white-space:nowrap}
.dsite .tick{background:var(--main);color:#fff;overflow:hidden;white-space:nowrap;font-weight:600;font-size:15px}
.dsite .tick div{display:inline-block;padding:9px 0;animation:dvtick 40s linear infinite}
.dsite .tick span{margin:0 28px}.dsite .tick span::before{content:"✦ ";color:var(--gold)}
@keyframes dvtick{to{transform:translateX(-50%)}}
.dsite .page{display:none}
${DEV_CSS_PAGES.map(p => `.dsite[data-page=${p}] .page.${p}`).join(",")}{display:block}
${DEV_CSS_PAGES.map(p => `.dsite[data-page=${p}] .links [data-go=${p}]`).join(",")}{display:inline-block;background:var(--main);color:#fff}
.dsite .in{max-width:1180px;margin:0 auto;padding:64px 5%}
.dsite .alt{background:var(--soft)}
.dsite .sh{margin-bottom:28px;max-width:62ch}.dsite .sh h2{font-size:clamp(30px,4.4cqw,46px);color:var(--deep)}.dsite .sh p{margin-top:10px;font-size:17px;opacity:.85}
.dsite .hero .hin{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:40px;align-items:center;padding-top:56px}
.dsite .eyebrow{display:inline-block;color:var(--main);font-weight:700;margin-bottom:12px}
.dsite h1{font-size:clamp(36px,6cqw,64px);color:var(--deep)}
.dsite .hero p{font-size:18px;margin-top:16px;max-width:52ch}
.dsite .art{border-radius:var(--r);overflow:hidden;aspect-ratio:5/4;background:var(--soft);display:grid;place-items:center}
.dsite .art svg{width:90%;height:90%}.dsite .art img{width:100%;height:100%;object-fit:cover}
.dsite .btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}
.dsite .btn{display:inline-flex;align-items:center;gap:8px;border:0;border-radius:99px;padding:13px 24px;background:var(--main);color:#fff;font-weight:700;cursor:pointer;text-decoration:none;font-size:16px}
.dsite .btn.ghost{background:none;color:var(--main);box-shadow:inset 0 0 0 2px var(--main)}
.dsite .btn.gold{background:var(--gold);color:#2b1a00}
.dsite .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;margin-top:40px}
.dsite .stat{background:#fff;border-radius:var(--r);padding:18px 20px;border-left:5px solid var(--gold)}
.dsite .stat b{display:block;font-family:var(--fd);font-size:30px;color:var(--main)}
.dsite .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:18px}
.dsite .card{background:#fff;border-radius:var(--r);padding:22px;box-shadow:0 1px 0 #0000000f}
.dsite .card h3{font-size:22px;color:var(--deep);margin-bottom:6px}
.dsite .card .price{display:inline-block;margin:6px 0 10px;font-weight:800;color:var(--main);font-size:18px}
.dsite .card .btn{margin-top:14px;padding:10px 18px;font-size:15px}
.dsite .times{background:#fff;border-radius:var(--r);overflow:hidden}
.dsite .times h3{background:var(--deep);color:#fff;padding:14px 20px;font-size:20px}
.dsite .times li{display:flex;justify-content:space-between;gap:16px;padding:12px 20px;border-bottom:1px solid #0000000d}
.dsite .times ul{list-style:none;margin:0;padding:0}.dsite .times li b{white-space:nowrap;color:var(--main)}
.dsite .two{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:22px;align-items:start}
.dsite .note{margin-top:18px;background:#fff;border-left:5px solid var(--gold);border-radius:var(--r);padding:14px 18px}
.dsite .split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:40px;align-items:start}
.dsite .split p{font-size:17px}
.dsite .aimg{width:100%;border-radius:var(--r);margin-top:22px;aspect-ratio:4/3;object-fit:cover}
.dsite .people{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:18px;margin-top:20px}
.dsite .person{background:#fff;border-radius:var(--r);padding:20px;text-align:center}
.dsite .av{width:104px;height:104px;border-radius:50%;margin:0 auto 12px;background:var(--soft);display:grid;place-items:center;font:600 30px var(--fd);color:var(--main);overflow:hidden;border:3px solid var(--gold)}
.dsite .av img{width:100%;height:100%;object-fit:cover}
.dsite .person span{display:block;font-size:14px;opacity:.75}
.dsite .ev{display:grid;grid-template-columns:auto minmax(0,1fr);gap:18px;align-items:center;background:#fff;border-radius:var(--r);padding:16px 20px}
.dsite .ev .dt{background:var(--main);color:#fff;border-radius:calc(var(--r) - 4px);padding:10px 14px;font-weight:800;text-align:center;min-width:110px;font-size:14px}
.dsite .evs{display:grid;gap:12px}
.dsite .gal{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px}
.dsite .gal figure{margin:0;background:#fff;border-radius:var(--r);overflow:hidden}
.dsite .gal img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}
.dsite .gal .ph{aspect-ratio:4/3;display:grid;place-items:center;background:var(--soft);color:var(--deep);font-weight:700;padding:12px;text-align:center}
.dsite figcaption{padding:10px 14px;font-weight:700}
.dsite .cow{background:#fff;border-radius:var(--r);overflow:hidden;display:flex;flex-direction:column}
.dsite .cow .cimg{aspect-ratio:4/3;background:var(--soft);display:grid;place-items:center}
.dsite .cow .cimg img{width:100%;height:100%;object-fit:cover}.dsite .cow .cimg svg{width:70%}
.dsite .cow div.t{padding:18px 20px;flex:1}.dsite .cow h3{font-size:24px;color:var(--deep)}.dsite .cow .breed{color:var(--main);font-weight:700;font-size:14px}
.dsite .cow .btn{margin:0 20px 20px;justify-content:center}
.dsite .sched{list-style:none;margin:0;padding:0;border-left:3px solid var(--gold);margin-left:8px}
.dsite .sched li{position:relative;padding:0 0 18px 24px}.dsite .sched li::before{content:"";position:absolute;left:-9px;top:4px;width:15px;height:15px;border-radius:50%;background:var(--main);border:3px solid var(--bg)}
.dsite .sched b{display:block;color:var(--main)}
.dsite form.vol{background:#fff;border-radius:var(--r);padding:22px;display:grid;gap:12px}
.dsite form.vol label{display:grid;gap:4px;font-weight:600;font-size:14px}
.dsite form.vol :is(input,select){padding:11px 12px;border:1.5px solid #0000002a;border-radius:10px;background:#fff;color:var(--ink);font-size:16px}
.dsite .give{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:22px}
.dsite .qr{background:#fff;border-radius:var(--r);padding:22px;text-align:center}
.dsite .qr img{width:220px;max-width:100%;aspect-ratio:1;object-fit:contain;border-radius:10px;border:1px solid #0000001a}
.dsite .qrph{width:220px;max-width:100%;aspect-ratio:1;margin:8px auto 0;border:2px dashed #0000003a;border-radius:10px;display:grid;place-items:center;padding:16px;font-size:14px;opacity:.7}
.dsite .qr .id{font:700 18px ui-monospace,monospace;background:var(--soft);border-radius:10px;padding:10px;margin:12px 0;overflow-wrap:anywhere}
.dsite .rows{display:grid;gap:4px}.dsite .rows div{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dashed #00000022;padding:8px 0}.dsite .rows span{opacity:.7}
.dsite .crow{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px solid #0000000f}
.dsite .crow small{display:block;opacity:.65}.dsite .crow a{color:var(--deep);font-weight:700;overflow-wrap:anywhere}
.dsite .crow svg,.dsite .btn svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;flex:none}
.dsite .map{border-radius:var(--r);overflow:hidden;background:var(--soft);min-height:300px;display:grid}
.dsite .map iframe{width:100%;height:100%;min-height:300px;border:0}
.dsite .band{background:var(--deep);color:#fff}.dsite .band .in{display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between;padding:48px 5%}
.dsite .band h2{font-size:clamp(26px,3.6cqw,40px);color:#fff;max-width:28ch}
.dsite footer{background:#1a0e0a;color:#f3e9dc;margin-top:auto}.dsite.gs-gauseva footer{background:#142211}
.dsite footer .in{display:grid;grid-template-columns:2fr 1fr 1.4fr;gap:28px;padding:48px 5% 20px}
.dsite footer h4{margin:0 0 10px;font-size:14px;opacity:.7}.dsite footer button{background:none;border:0;color:inherit;padding:3px 0;cursor:pointer;display:block}
.dsite footer a{color:inherit}.dsite .fbot{grid-column:1/-1;border-top:1px solid #ffffff22;padding-top:14px;font-size:14px;opacity:.8}
.dsite .wa{position:sticky;bottom:18px;align-self:flex-end;margin:-74px 18px 18px auto;width:56px;height:56px;border-radius:50%;background:#25d366;display:grid;place-items:center;z-index:9;box-shadow:0 6px 20px #0004}
.dsite .wa svg{width:30px;height:30px}
@container (max-width:1240px){.dsite nav{flex-wrap:wrap;row-gap:8px}.dsite .links{order:3;width:100%}}
@container (max-width:760px){.dsite .hero .hin,.dsite .split{grid-template-columns:1fr}.dsite .in{padding:44px 5%}.dsite footer .in{grid-template-columns:1fr}.dsite nav{flex-wrap:wrap}.dsite .links{order:3;width:100%}.dsite .ev{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.dsite .tick div{animation:none}}
`;

function devHtml(d, type, page){
  const fam = designs[type].family, P = DEV_PAGES[fam];
  if (!P.includes(page)) page = "home";
  const pic = v => String(v || "").startsWith("data:image/") ? esc(v) : "";
  const bi = (en, hi) => { en = String(en ?? ""); hi = String(hi ?? "").trim(); return hi && hi !== en.trim() ? `<span class="l-en">${esc(en)}</span><span class="l-hi">${esc(hi)}</span>` : esc(en); };
  const T = k => bi(d[k], d[k + "Hi"]);
  const u = k => bi(DEV_UI[k][0], DEV_UI[k][1]);
  const go = p => `onclick="var s=this.closest('.dsite');s.dataset.page='${p}';s.scrollIntoView()"`;
  const menu = p => bi((d.menu && d.menu[p]) || DEV_MENU[fam][p][0], (d.menuHi && d.menuHi[p]) || DEV_MENU[fam][p][1]);
  const rowsOf = k => { const en = String(d[k] || "").split("\n"), hi = String(d[k + "Hi"] || "").split("\n"); return en.map((x, i) => { const [h, ...r] = x.split(":"); const [hh, ...rh] = String(hi[i] || "").split(":"); return {h:h.trim(), r:r.join(":").trim(), hh:(hh || "").trim(), rh:rh.join(":").trim()}; }).filter(x => x.h || x.r); };
  const {cls, style} = styleOpts(d, false);
  const wa = waLink(d);
  const contacts = rowsOf("contact");
  const phoneRow = contacts.find(x => /phone|mobile|call|फ़ोन|फोन/i.test(x.h));
  const phone = phoneRow && phoneRow.r.replace(/[^\d+]/g, "").length >= 6 ? phoneRow.r.replace(/[^\d+]/g, "") : "";
  const emailRow = contacts.find(x => /mail/i.test(x.h) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x.r));
  const addrRow = contacts.find(x => /address|visit|location|पता/i.test(x.h));
  const mapUrl = addrRow ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(addrRow.r) : "";
  const tel = phone ? `<a class="btn" href="tel:${esc(phone)}">${ico("phone")}${u("callNow")}</a>` : "";
  const waBtn = wa ? `<a class="btn ghost" href="${wa}" target="_blank" rel="noopener">${u("waUs")}</a>` : "";
  const waText = t => wa ? esc(wa + "?text=" + encodeURIComponent(t)) : "";
  const logo = pic(d.logo) ? `<img src="${pic(d.logo)}" alt="">` : "";
  const nav = P.map(p => `<button data-go="${p}" ${go(p)}>${menu(p)}</button>`).join("");
  const tick = lines(d.ticker).length && !d.hideTicker ? (() => { const en = lines(d.ticker), hi = lines(d.tickerHi); const items = en.map((x, i) => `<span>${bi(x, hi[i])}</span>`).join(""); return `<div class="tick" aria-label="Announcements"><div>${items}${items}</div></div>`; })() : "";
  const stats = d.hideStats ? "" : `<div class="stats">${rowsOf("stats").map(x => `<div class="stat"><b>${bi(x.h, x.hh)}</b><span>${bi(x.r, x.rh)}</span></div>`).join("")}</div>`;
  const timeList = (k, title) => `<div class="times"><h3>${title}</h3><ul>${rowsOf(k).map(x => `<li><span>${bi(x.h, x.hh)}</span><b>${bi(x.r, x.rh)}</b></li>`).join("")}</ul></div>`;
  const card = (x, extra = "") => `<div class="card"><h3>${bi(x.h, x.hh)}</h3>${x.r ? `<p>${bi(x.r, x.rh)}</p>` : ""}${extra}</div>`;
  const priced = (x, extra) => { const [pe, ...re] = x.r.split("·"), [ph, ...rh] = x.rh.split("·"); return re.length ? `<div class="card"><h3>${bi(x.h, x.hh)}</h3><span class="price">${bi(pe.trim(), (ph || "").trim())}</span><p>${bi(re.join("·").trim(), rh.join("·").trim())}</p>${extra}</div>` : card(x, extra); };
  const items = Array.isArray(d.items) ? d.items : [];
  const initials = n => String(n || "").split(/\s+/).filter(w => /^[\p{L}]/u.test(w) && !/^(shri|sri|pt|pandit|acharya|dr)\.?$/i.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase();
  const cowSvg = `<svg viewBox="0 0 400 320" aria-hidden="true"><g fill="var(--main)" opacity=".55"><path d="M120 176c0-26 22-40 60-40h70c22 0 36 12 40 30l14 4c10 3 14 12 10 20l-8 14c-4 6-12 8-20 4l-8-4c-6 16-16 26-30 30v44h-14v-40h-62v40h-14v-44c-24-8-38-26-38-58z"/><path d="M300 160l14-22 6 4-10 20zM312 168l24-12 3 6-22 12z"/></g></svg>`;
  const photos = (d.photos || []).map(x => pic(x.img) ? `<figure><img src="${pic(x.img)}" alt="${esc(x.cap)}" loading="lazy"><figcaption>${esc(x.cap)}</figcaption></figure>` : `<figure><div class="ph">${esc(x.cap)}</div></figure>`).join("");

  // donate: UPI QR, UPI app button, bank details
  const upi = /^[\w.\-]{2,}@[\w.\-]{2,}$/.test(String(d.upi || "").trim()) ? String(d.upi).trim() : "";
  const upiLink = upi ? `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(d.upiName || d.name || "")}&cu=INR` : "";
  const donate = `<div class="give">
<div class="qr"><h3>${u("scan")}</h3>${pic(d.qrImg) ? `<img src="${pic(d.qrImg)}" alt="UPI QR code">` : d._edit ? `<div class="qrph">Upload your UPI QR code in the Donate page boxes</div>` : ""}${upi ? `<div class="id">${esc(upi)}</div><div class="btns" style="justify-content:center;margin-top:8px"><a class="btn" href="${esc(upiLink)}">${u("payUpi")}</a><button class="btn ghost" onclick="navigator.clipboard&&navigator.clipboard.writeText('${esc(upi)}');this.textContent=this.closest('.dsite').dataset.lang==='hi'?'कॉपी हो गया':'Copied'">${u("copyUpi")}</button></div>` : ""}</div>
<div class="card"><h3>${u("bank")}</h3><div class="rows">${rowsOf("bank").map(x => `<div><span>${bi(x.h, x.hh)}</span><b>${esc(x.r)}</b></div>`).join("")}</div>${d.donateNote ? `<p class="note">${T("donateNote")}</p>` : ""}</div>
</div>${rowsOf("donateFor").length ? `<div class="cards" style="margin-top:22px">${rowsOf("donateFor").map(x => card(x, wa ? `<a class="btn gold" href="${waText("Donation: " + x.h)}" target="_blank" rel="noopener">${u("donateNow")}</a>` : "")).join("")}</div>` : ""}`;

  // seva / puja cards with booking
  const seva = rowsOf("list").map(x => priced(x, wa ? `<a class="btn" href="${waText((fam === "tm" ? "I would like to book: " : "I would like to offer: ") + x.h)}" target="_blank" rel="noopener">${fam === "tm" ? u("book") : u("donateNow")}</a>` : phone ? `<a class="btn" href="tel:${esc(phone)}">${u("callBook")}</a>` : "")).join("");

  // volunteer form (gaushala): opens WhatsApp or email with the details filled in
  const sendTo = wa ? wa + "?text=" : emailRow ? `mailto:${emailRow.r}?subject=${encodeURIComponent("Volunteer request")}&body=` : "";
  const helpOpts = (d.helpOptions ? String(d.helpOptions) : DEV_UI.helpOpts[0]).split(",").map(s => s.trim()).filter(Boolean);
  const helpHi = (d.helpOptionsHi ? String(d.helpOptionsHi) : DEV_UI.helpOpts[1]).split(",").map(s => s.trim());
  const form = sendTo ? `<form class="vol" onsubmit="event.preventDefault();var e=this.elements,t=[${esc(JSON.stringify("Volunteer request: " + (d.name || "")))},'Name: '+e.n.value,'Mobile: '+e.p.value,'Help: '+e.h.value,'Date: '+e.d.value].join('\\n');window.open(${esc(JSON.stringify(sendTo))}+encodeURIComponent(t),'_blank')">
<label>${u("yourName")}<input name="n" required autocomplete="name"></label><label>${u("phone")}<input name="p" required type="tel" inputmode="tel" autocomplete="tel"></label>
<label>${u("help")}<select name="h">${helpOpts.map((o, i) => `<option value="${esc(o)}">${esc(o)}${helpHi[i] && helpHi[i] !== o ? " / " + esc(helpHi[i]) : ""}</option>`).join("")}</select></label><label>${u("date")}<input name="d" type="date"></label>
<button class="btn" type="submit">${wa ? u("send") : u("sendMail")}</button></form>` : "";

  const ev = rowsOf("events");
  const evList = list => `<div class="evs">${list.map(x => { const [dt, ...rest] = x.r.split("·"), [dth, ...resth] = x.rh.split("·"); return `<div class="ev"><div class="dt">${bi(dt.trim(), (dth || "").trim())}</div><div><h3>${bi(x.h, x.hh)}</h3>${rest.length ? `<p>${bi(rest.join("·").trim(), resth.join("·").trim())}</p>` : ""}</div></div>`; }).join("")}</div>`;
  const people = items.map(x => { const n = x.name || ""; return `<div class="person"><div class="av">${pic(x.img) ? `<img src="${pic(x.img)}" alt="${esc(n)}">` : esc(initials(n))}</div><h3>${bi(n, x.nameHi)}</h3><span>${bi(x.role, x.roleHi)}</span></div>`; }).join("");
  const cows = items.map(x => `<div class="cow"><div class="cimg">${pic(x.img) ? `<img src="${pic(x.img)}" alt="${esc(x.name)}" loading="lazy">` : cowSvg}</div><div class="t"><h3>${bi(x.name, x.nameHi)}</h3><div class="breed">${bi(x.breed, x.breedHi)}</div><p>${bi(x.story, x.storyHi)}</p></div>${wa ? `<a class="btn gold" href="${waText("I would like to sponsor " + (x.name || "a cow"))}" target="_blank" rel="noopener">${u("sponsor")}</a>` : `<button class="btn gold" ${go("donate")}>${u("sponsor")}</button>`}</div>`).join("");

  const contactRows = contacts.map(x => { const v = x.r; const link = /mail/i.test(x.h) && /@/.test(v) ? "mailto:" + v : /phone|mobile|call|फ़ोन|फोन/i.test(x.h) && v.replace(/[^\d+]/g, "").length >= 6 ? "tel:" + v.replace(/[^\d+]/g, "") : /address|visit|location|पता/i.test(x.h) ? mapUrl : ""; const icon = /phone|mobile|call|फ़ोन|फोन/i.test(x.h) ? "phone" : /mail/i.test(x.h) ? "mail" : /address|visit|location|पता/i.test(x.h) ? "pin" : "dot"; return `<div class="crow">${ico(icon)}<div><small>${bi(x.h, x.hh)}</small>${link ? `<a href="${esc(link)}"${link.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${bi(v, x.rh)}</a>` : bi(v, x.rh)}</div></div>`; }).join("");
  const map = addrRow ? `<div class="map"><iframe title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=${esc(encodeURIComponent(addrRow.r))}&z=15&output=embed"></iframe></div>` : "";
  const soc = socials(d).map(([n, url]) => `<a href="${url}" target="_blank" rel="noopener">${n}</a>`).join(" · ");
  const head = (t, s) => `<div class="sh"><h2>${T(t)}</h2>${d[s] ? `<p>${T(s)}</p>` : ""}</div>`;

  const homeExtra = fam === "tm"
    ? `<section class="page home alt"><div class="in"><div class="two">${timeList("timings", u("todayTimes"))}<div><div class="sh"><h2>${u("upcoming")}</h2></div>${evList(ev.slice(0, 3))}<div class="btns"><button class="btn ghost" ${go("events")}>${u("allFest")}</button></div></div></div></div></section>`
    : `<section class="page home alt"><div class="in"><div class="sh"><h2>${u("meetCows")}</h2></div><div class="cards">${cows.split('<div class="cow">').slice(1, 4).map(x => '<div class="cow">' + x).join("")}</div><div class="btns"><button class="btn ghost" ${go("cows")}>${menu("cows")}</button><button class="btn" ${go("seva")}>${u("seeSeva")}</button></div></div></section>`;

  return `<div class="dsite ${type}${cls}" data-page="${page}" data-lang="${d.lang === "hi" ? "hi" : "en"}"${style}>
${d.announce ? `<div class="ann">${T("announce")}</div>` : ""}
<nav><span class="brand">${logo}${T("name")}</span><div class="links">${nav}</div><button class="lang" onclick="var s=this.closest('.dsite');s.dataset.lang=s.dataset.lang==='hi'?'en':'hi'" aria-label="Change language">${u("lang")}</button></nav>${tick}
<section class="page home hero"><div class="in hin"><div>${d.tagline ? `<span class="eyebrow">${T("tagline")}</span>` : ""}<h1>${T("title")}</h1><p>${T("intro")}</p><div class="btns"><button class="btn" ${go("donate")}>${T("ctaText")}</button><button class="btn ghost" ${go(fam === "tm" ? "darshan" : "visit")}>${menu(fam === "tm" ? "darshan" : "visit")}</button></div></div><div class="art">${pic(d.heroImg) ? `<img src="${pic(d.heroImg)}" alt="">` : DEV_ART[fam]}</div></div><div class="in" style="padding-top:0">${stats}</div></section>
${homeExtra}
<section class="page about"><div class="in"><div class="split"><div><h2 class="sh" style="font-size:clamp(30px,4.4cqw,46px);color:var(--deep)">${T("aboutTitle")}</h2>${pic(d.aboutImg) ? `<img class="aimg" src="${pic(d.aboutImg)}" alt="">` : ""}</div><p>${T("about")}</p></div>
${fam === "tm" ? (items.length ? `<div style="margin-top:48px">${head("itemsTitle", "itemsIntro")}<div class="people">${people}</div></div>` : "") : (rowsOf("why").length && !d.hideWhy ? `<div style="margin-top:48px">${head("whyTitle", "whyIntro")}<div class="cards">${rowsOf("why").map(x => card(x)).join("")}</div></div>` : "")}</div></section>
${fam === "tm" ? `<section class="page darshan"><div class="in">${head("darshanTitle", "darshanIntro")}<div class="two">${timeList("timings", u("hours"))}${timeList("aarti", T("aartiTitle"))}</div>${d.darshanNote ? `<p class="note">${T("darshanNote")}</p>` : ""}</div></section>
<section class="page seva alt"><div class="in">${head("servicesTitle", "servicesIntro")}<div class="cards">${seva}</div>${d.annadan ? `<div class="note" style="margin-top:28px"><h3 style="color:var(--deep);margin-bottom:6px">${T("annadanTitle")}</h3><p>${T("annadan")}</p></div>` : ""}</div></section>
<section class="page events"><div class="in">${head("eventsTitle", "eventsIntro")}${evList(ev)}</div></section>`
: `<section class="page cows"><div class="in">${head("itemsTitle", "itemsIntro")}<div class="cards">${cows}</div>${d.adoptNote ? `<p class="note">${T("adoptNote")}</p>` : ""}</div></section>
<section class="page seva alt"><div class="in">${head("servicesTitle", "servicesIntro")}<div class="cards">${seva}</div><div style="margin-top:48px" class="two"><div>${head("scheduleTitle", "scheduleIntro")}<ul class="sched">${rowsOf("schedule").map(x => `<li><b>${bi(x.h, x.hh)}</b>${bi(x.r, x.rh)}</li>`).join("")}</ul></div></div></div></section>
<section class="page visit"><div class="in">${head("visitTitle", "visitIntro")}<div class="two">${timeList("timings", u("hours"))}<div><h3 style="font-size:24px;color:var(--deep);margin-bottom:12px">${T("volunteerTitle")}</h3>${d.volunteerIntro ? `<p style="margin-bottom:14px">${T("volunteerIntro")}</p>` : ""}${form}</div></div></div></section>`}
<section class="page gallery${fam === "tm" ? " alt" : ""}"><div class="in">${head("galleryTitle", "galleryIntro")}<div class="gal">${photos}</div></div></section>
<section class="page donate${fam === "gs" ? " alt" : ""}"><div class="in">${head("donateTitle", "donateIntro")}${donate}</div></section>
<section class="page home band"><div class="in"><h2>${T("bandTitle")}</h2><button class="btn gold" ${go("donate")}>${u("donateNow")}</button></div></section>
<section class="page contact"><div class="in">${head("contactTitle", "contactIntro")}<div class="split"><div>${contactRows}<div class="btns">${tel}${waBtn}${mapUrl ? `<a class="btn ghost" href="${esc(mapUrl)}" target="_blank" rel="noopener">${ico("pin")}${u("directions")}</a>` : ""}</div></div>${map}</div></div></section>
<footer><div class="in"><div><div class="brand" style="color:inherit">${T("name")}</div><p style="margin-top:10px;opacity:.8">${T("tagline")}</p></div><div><h4>${u("pages")}</h4>${P.map(p => `<button ${go(p)}>${menu(p)}</button>`).join("")}</div><div><h4>${u("contact")}</h4>${contacts.map(x => `<p>${bi(x.r, x.rh)}</p>`).join("")}${soc ? `<p style="margin-top:10px">${soc}</p>` : ""}</div><div class="fbot">© ${T("name")}${d.footerNote ? ` · ${T("footerNote")}` : ""}</div></div></footer>
${waButton(d)}
</div>`;
}

export const css = legacyCss + v2Css + devCss;

const IC = {
  doc:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  calc:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01"/>',
  shield:'<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  chart:'<path d="M4 20h16M7 16v-4M12 16V8M17 16V5"/>',
  brief:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 13h18"/>',
  bank:'<path d="M3 10l9-6 9 6M5 10v8M10 10v8M14 10v8M19 10v8M3 20h18"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  hanger:'<path d="M12 8a2.2 2.2 0 1 1 2.2-2.2"/><path d="M12 8v1.5L3.3 16.2a1 1 0 0 0 .6 1.8h16.2a1 1 0 0 0 .6-1.8L12 9.5"/>',
  shirt:'<path d="M8 3l4 2 4-2 5 4-3 3.5-2-1.2V21H8V9.3l-2 1.2L3 7z"/>',
  tag:'<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  leaf:'<path d="M5 19C5 10 11 5 20 5c0 9-5 14-14 14"/><path d="M5 19l8-8"/>',
  truck:'<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  swap:'<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  ruler:'<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
  wrench:'<path d="M14.7 6.3a4 4 0 0 0-5.3 5.3l-5.9 5.9a1.5 1.5 0 0 0 2.1 2.1l5.9-5.9a4 4 0 0 0 5.3-5.3l-2.6 2.6-2.1-.5-.5-2.1z"/>',
  hammer:'<path d="M14 3.5l6.5 6.5-3 3L11 6.5z"/><path d="M12.8 8.2L4 17a1.4 1.4 0 0 0 2 2l8.8-8.8"/>',
  drill:'<path d="M3 6h12v7H3z"/><path d="M15 8.5h4M19 9.5h2.5M6 13l-1 7h4.5l1-7"/>',
  bolt:'<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z"/><circle cx="12" cy="12" r="3"/>',
  roller:'<rect x="3" y="3" width="15" height="5" rx="1.5"/><path d="M18 5.5h2.5V11H12v3"/><rect x="10.5" y="14" width="3" height="7" rx="1"/>',
  tap:'<path d="M3 7v7M3 9h9a5 5 0 0 1 5 5v1h-4v-1a1 1 0 0 0-1-1H3"/><path d="M9 9V5M6 5h6M15 19v2"/>',
  plug:'<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
  phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  pin:'<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  check:'<path d="M5 12l5 5 9-10"/>',
  cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  dot:'<circle cx="12" cy="12" r="3"/>',
  scale:'<path d="M12 3v17M7 20h10M4 7h16M12 5.5a1.5 1.5 0 1 0 0-.01"/><path d="M6 7l-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0z"/>',
  gavel:'<path d="M13.5 3.5l7 7M10 7l7 7M12 5l-4 4 7 7 4-4M9.5 12.5L3 19l2 2 6.5-6.5M12 21h9"/>',
  people:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0M16 4.8a3.2 3.2 0 0 1 0 6.4M18 14.2a6 6 0 0 1 3 5.8"/>',
  home:'<path d="M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-6h4v6"/>',
  pen:'<path d="M4 20l4-1 11-11-3-3L5 16zM14 7l3 3M4 20h16"/>'
};
const WA = '<svg viewBox="0 0 24 24" aria-hidden="true" style="fill:#fff;stroke:none"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.6 2.1 1.1 1 2 1.3 2.3 1.4.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>';
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k] || IC.dot}</svg>`;

// Pick an icon from the card's own words, so icons stay right when customers edit text.
const KEYS = {
  ca: [[/income|itr|return|tax plan/i,"doc"],[/gst|indirect/i,"calc"],[/audit|assurance/i,"shield"],[/company|llp|roc|incorporat|registration/i,"bank"],[/account|book|payroll|mis/i,"chart"],[/international|nri|transfer pricing/i,"globe"],[/cfo|advis|startup|structur|transaction/i,"brief"]],
  fa: [[/ship|deliver/i,"truck"],[/exchange|return/i,"swap"],[/fabric|natural|cotton|linen|handwoven|weav/i,"leaf"],[/measure|fit|tailor|size/i,"ruler"],[/price|offer|sale/i,"tag"]],
  lw: [[/criminal|bail|fir\b|white.collar/i,"gavel"],[/family|divorce|matrimon|custody|marriage/i,"people"],[/property|real estate|land|rera|tenan/i,"home"],[/corporate|company|commercial|startup|merger/i,"brief"],[/contract|draft|document|deed|will|agreement/i,"pen"],[/bank|insolven|ibc|recover|cheque|nclt/i,"bank"],[/tax|gst/i,"calc"],[/trademark|copyright|patent|intellectual|\bip\b/i,"shield"],[/employ|labour|service matter|workplace/i,"people"],[/litigation|court|arbitration|dispute|civil|writ|appeal|consumer/i,"scale"]],
  nw: [],
  hw: [[/power|drill|grinder/i,"drill"],[/hand tool|spanner|hammer|toolkit/i,"wrench"],[/plumb|pipe|tap|sanit|bath/i,"tap"],[/electric|wire|switch|mcb|light/i,"plug"],[/paint|tint|colour|color/i,"roller"],[/fasten|screw|bolt|anchor|nut/i,"bolt"],[/measur|ruler|level/i,"ruler"],[/deliver|transport/i,"truck"],[/rent|repair|service|key/i,"wrench"]]
};
const CYCLE = {ca:["doc","calc","shield","bank","chart","brief"], fa:["hanger","shirt","tag","leaf"], hw:["drill","hammer","tap","plug","roller","bolt"], lw:["scale","gavel","brief","home","people","pen"], nw:["doc"]};
const WHY = [[/deliver|dispatch|ship|site/i,"truck"],[/price|fee|rate|cost|credit|pricing/i,"tag"],[/time|fast|quick|remind|hour|day|date/i,"clock"],[/genuine|quality|review|fair|confiden|secure|safe/i,"shield"],[/confiden|privacy|privilege/i,"shield"],[/advice|help|expert|know|partner|contact|senior/i,"check"],[/court|hearing|represent|litigat/i,"scale"],[/fabric|natural|dye|cotton|linen/i,"leaf"]];
const whyIcon = (fam, text, i) => (WHY.find(([re]) => re.test(text)) || [0, ["shield","check","clock"][i % 3]])[1];
const iconFor = (fam, text, i) => (KEYS[fam].find(([re]) => re.test(text)) || [0, CYCLE[fam][i % CYCLE[fam].length]])[1];

const pairs = s => lines(s).map(x => { const [h, ...r] = x.split(":"); return [h.trim(), r.join(":").trim()]; });
const safeUrl = (v, base) => { v = String(v || "").trim(); if (!v) return ""; if (/^https?:\/\//i.test(v)) return esc(v); return esc(base + v.replace(/^@/, "")); };
const lum = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(hex || ""); if (!m) return 0; const n = parseInt(m[1], 16); return (0.299*(n>>16) + 0.587*(n>>8&255) + 0.114*(n&255)) / 255; };
const okColor = v => /^#[0-9a-f]{6}$/i.test(v || "") ? v : "";
const extraOn = d => !!d.extraOn && lines(d.extra).length > 0;
const label = (d, p) => esc((d.menu && d.menu[p]) || (p === "extra" ? (d.extraTitle || "More") : p[0].toUpperCase() + p.slice(1)));

// Options the customer can set from the Style panel. Empty = template default.
function styleOpts(d, pro){
  let cls = "";
  if (["modern","elegant","bold","friendly"].includes(d.font)) cls += " f-" + d.font;
  if (["sharp","soft","round"].includes(d.corners)) cls += " r-" + d.corners;
  const c = okColor(d.accent);
  const style = c ? ` style="${pro ? `--acc:${c};--on:${lum(c) > .62 ? "#111" : "#fff"}` : `--main:${c}`}"` : "";
  return {cls, style};
}
const waLink = d => { const n = String(d.whatsapp || "").replace(/\D/g, ""); return n.length >= 10 ? `https://wa.me/${n.length === 10 ? "91" + n : n}` : ""; };
const waButton = d => waLink(d) ? `<a class="wa" href="${waLink(d)}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">${WA}</a>` : "";
const socials = d => [["Instagram", safeUrl(d.instagram, "https://instagram.com/")],["Facebook", safeUrl(d.facebook, "https://facebook.com/")],["LinkedIn", safeUrl(d.linkedin, "https://linkedin.com/in/")]].filter(x => x[1]);

// Content of the extra page, in the old (classic) look.
function legacyExtra(d){
  const k = d.extraKind || "steps";
  let body;
  if (k === "brands") body = lines(d.extra).map(x => `<div class="card"><h3>${esc(x)}</h3></div>`).join("");
  else if (k === "pricing") body = lines(d.extra).map(x => { const [n, p, ...f] = x.split(":"); return `<div class="card"><h3>${esc(n)}</h3><div class="ext-price">${esc((p || "").trim())}</div><ul class="ext-ul">${f.join(":").split(",").filter(s => s.trim()).map(s => `<li>${esc(s.trim())}</li>`).join("")}</ul></div>`; }).join("");
  else body = pairs(d.extra).map(([h, r]) => k === "reviews" ? `<div class="card"><p>“${esc(r)}”</p><h3>${esc(h)}</h3></div>` : `<div class="card"><h3>${esc(h)}</h3><p>${esc(r)}</p></div>`).join("");
  return `<section class="page extra"><h2>${esc(d.extraTitle || "More")}</h2><div class="grid">${body}</div></section>`;
}

// ---------- the nine new designs ----------
function proHtml(d, type, page){
  const fam = designs[type].family;
  const P = PAGES.filter(p => p !== "extra" || extraOn(d));
  const go = p => `onclick="this.closest('.psite').dataset.page='${p}'"`;
  const pic = v => String(v || "").startsWith("data:image/") ? esc(v) : "";
  const {cls, style} = styleOpts(d, true);
  const cta = esc(d.ctaText || "Contact us");
  const logo = pic(d.logo) ? `<img class="logo" src="${pic(d.logo)}" alt="">` : "";
  const nav = P.map(p => `<button class="lnk" data-go="${p}" ${go(p)}>${label(d, p)}</button>`).join("");
  const dates = pairs(d.ticker);
  // v3: products / categories / stories can be rows with their own photo (d.items). Old sites use d.list.
  const rich = Array.isArray(d.items) && d.items.length ? d.items : null;
  const items = rich ? rich.map(x => [String(x.name || x.h || ""), String(x.detail || x.price || x.r || "")]) : pairs(d.list);
  const initials = n => { const skip = /^(and|of|the|&|associates|advocates|solicitors|llp|law|chambers|co\.?|adv\.?|dr\.?|mr\.?|ms\.?|mrs\.?)$/i; const w = String(n || "").split(/\s+/).filter(x => /^[\p{L}]/u.test(x) && !skip.test(x)); return (w.length ? w : String(n || "").split(/\s+/)).slice(0, 2).map(x => x[0] || "").join("").toUpperCase(); };

  let art = "";
  if (fam === "nw") art = "";
  else if (fam === "ca") art = `<div class="due"><b>${ico("cal")}${esc(d.datesTitle || "Upcoming due dates")}</b><ul>${dates.map(([h, r]) => `<li><span>${esc(h)}</span><span>${esc(r)}</span></li>`).join("")}</ul><small>Dates change each year. Confirm on the official portal.</small></div>`;
  else if (fam === "fa") art = `<div class="look">${ico("hanger")}<span>${esc((d.photos && d.photos[0] && d.photos[0].cap) || d.name)}</span></div>`;
  else if (fam === "lw") art = `<div class="seal"><div class="mono">${logo ? `<img src="${pic(d.logo)}" alt="">` : esc(initials(d.name))}</div><b>${esc(d.name)}</b>${d.tagline ? `<em>${esc(d.tagline)}</em>` : ""}<ul>${items.slice(0, 4).map(([h], i) => `<li>${ico(iconFor("lw", h, i))}${esc(h)}</li>`).join("")}</ul></div>`;
  else art = `<div class="tools">${items.slice(0, 4).map(([h], i) => `<div>${ico(iconFor("hw", h, i))}${esc(h)}</div>`).join("")}</div>`;
  if (pic(d.heroImg)) art = `<img src="${pic(d.heroImg)}" alt="">` + (fam === "ca" || fam === "lw" ? art : "");

  const stats = d.hideStats ? "" : `<div class="stats">${lines(d.stats).map(x => { const i = x.indexOf(":"); return i > 0 ? `<div class="stat"><b>${esc(x.slice(0, i))}</b><span>${esc(x.slice(i + 1).trim())}</span></div>` : `<div class="stat"><b>${esc(x)}</b></div>`; }).join("")}</div>`;
  const tickItems = fam === "ca" ? "" : lines(d.ticker).map(x => `<span>${esc(x)}</span>`).join("");
  const tick = tickItems && !d.hideTicker ? `<div class="tick" aria-hidden="true">${fam === "nw" ? `<b>${esc(d.tickerLabel || "Breaking")}</b>` : ""}<div>${tickItems}${tickItems}</div></div>` : "";
  const open = lines(d.hours)[0] ? `<div class="open">${ico("clock")}${esc(lines(d.hours)[0])}</div>` : "";

  // newspaper stories: "Section: Headline: Summary"
  const stories = fam !== "nw" ? [] : rich ? rich.map(x => ({sec:String(x.sec || "").trim(), h:String(x.h || x.name || "").trim(), r:String(x.r || x.detail || "").trim(), img:x.img})).filter(x => x.h || x.sec)
    : lines(d.list).map(x => { const [sec, h, ...r] = x.split(":"); return {sec:(sec || "").trim(), h:(h || "").trim(), r:r.join(":").trim()}; }).filter(x => x.h || x.sec);
  const secNames = [...new Set(stories.map(x => x.sec).filter(Boolean))];
  const TONES = ["#c8102e","#1f4e8c","#0f6b4f","#d9730d","#5b3cc4","#333333","#8a5a12","#0e7490"];
  const tone = sec => TONES[Math.max(0, secNames.indexOf(sec)) % TONES.length];
  const storyArt = (sec, lead) => `<svg class="story-art" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="stroke:none"><rect width="320" height="180" ${lead ? 'style="fill:var(--acc)"' : `fill="${tone(sec)}"`}/><g fill="#fff" opacity=".14">${[0,1,2,3,4,5,6].map(i => `<rect x="${20 + i*42}" y="${60 + (i*37) % 50}" width="30" height="${120 - (i*37) % 50}"/>`).join("")}</g><circle cx="262" cy="46" r="22" fill="#fff" opacity=".22"/><text x="20" y="40" fill="#fff" font-family="Georgia,serif" font-size="24" font-weight="700">${esc(sec)}</text></svg>`;
  const storyCard = (x, art) => `<article>${art ? (pic(x.img) ? `<img class="story-art" src="${pic(x.img)}" alt="">` : storyArt(x.sec)) : ""}<span class="kick">${esc(x.sec)}</span><h3>${esc(x.h)}</h3>${x.r ? `<p>${esc(x.r)}</p>` : ""}</article>`;
  const services = fam === "nw"
    ? secNames.map(sec => `<div class="secblock"><h3>${esc(sec)}</h3><div class="sgrid">${stories.filter(x => x.sec === sec).map(x => storyCard(x, true)).join("")}</div></div>`).join("")
    : fam === "fa"
    ? `<div class="cards pg">${(rich || items.map(([name, price]) => ({name, price}))).map(x => { const out = x.tag === "Sold out"; const order = waLink(d) && !out ? `<a class="order" href="${esc(waLink(d) + "?text=" + encodeURIComponent(`Hi, I would like to order: ${x.name || ""} (${x.price || ""})`))}" target="_blank" rel="noopener">Order on WhatsApp</a>` : ""; return `<div class="prod${out ? " out" : ""}"><div class="ph">${pic(x.img) ? `<img src="${pic(x.img)}" alt="${esc(x.name)}">` : ico("hanger")}${x.tag ? `<em class="ptag${x.tag === "Sale" ? " sale" : ""}">${esc(x.tag)}</em>` : ""}</div><div class="pi"><h3>${esc(x.name)}</h3><span>${x.old ? `<s>${esc(x.old)}</s> ` : ""}${esc(x.price)}</span></div>${x.note ? `<p class="pnote">${esc(x.note)}</p>` : ""}${order}</div>`; }).join("")}</div>`
    : `<div class="cards">${items.map(([h, r], i) => { const im = rich && pic(rich[i].img); return `<div class="c${im ? " hasimg" : ""}">${im ? `<img class="cimg" src="${im}" alt="">` : `<div class="ic">${ico(iconFor(fam, h + " " + r, i))}</div>`}<h3>${esc(h)}</h3><p>${esc(r)}</p></div>`; }).join("")}</div>`;
  const why = d.hideWhy ? "" : `<div class="why"><h3 style="font-size:clamp(22px,2.6cqw,30px);margin-bottom:22px">${esc(d.whyTitle || "Why choose us")}</h3><div class="cards">${pairs(d.why).map(([h, r], i) => `<div class="c"><div class="ic">${ico(whyIcon(fam, h + " " + r, i))}</div><h3>${esc(h)}</h3><p>${esc(r)}</p></div>`).join("")}</div></div>`;
  const faq = d.hideFaq ? "" : `<div class="faq"><h3>Common questions</h3>${lines(d.faq).map(x => { const i = x.indexOf("?") + 1; return `<details><summary>${esc(i ? x.slice(0, i) : x)}</summary><p>${esc(i ? x.slice(i).trim() : "")}</p></details>`; }).join("")}</div>`;
  const gal = fam === "lw" ? `<div class="team adv">${(d.photos || []).map(x => { const [n, ...r] = String(x.cap || "").split(":"); return `<div class="person"><div class="av">${pic(x.img) ? `<img src="${pic(x.img)}" alt="${esc(n.trim())}">` : esc(initials(n))}</div><h3>${esc(n.trim())}</h3><span>${esc(r.join(":").trim())}</span></div>`; }).join("")}</div>` : `<div class="gal">${(d.photos || []).map(x => pic(x.img) ? `<figure><img src="${pic(x.img)}" alt="${esc(x.cap)}"><figcaption>${esc(x.cap)}</figcaption></figure>` : `<div class="ph"><span>${esc(x.cap)}</span></div>`).join("")}</div>`;

  let extra = "";
  if (extraOn(d)){
    const k = d.extraKind || "steps";
    let body;
    if (k === "pricing") body = `<div class="plans">${lines(d.extra).map(x => { const [n, p, ...f] = x.split(":"); return `<div class="plan"><h3>${esc(n)}</h3><div class="pr">${esc((p || "").trim())}</div><ul>${f.join(":").split(",").filter(s => s.trim()).map(s => `<li>${ico("check")}<span>${esc(s.trim())}</span></li>`).join("")}</ul><button class="btn" ${go("contact")}>${cta}</button></div>`; }).join("")}</div>`;
    else if (k === "team") body = `<div class="team">${pairs(d.extra).map(([h, r]) => `<div class="person"><div class="av">${esc(h.split(/\s+/).map(w => w[0] || "").join("").slice(0, 2).toUpperCase())}</div><h3>${esc(h)}</h3><span>${esc(r)}</span></div>`).join("")}</div>`;
    else if (k === "reviews") body = `<div class="revs">${pairs(d.extra).map(([h, r]) => `<div class="rev"><blockquote>${esc(r)}</blockquote><b>${esc(h)}</b></div>`).join("")}</div>`;
    else if (k === "brands") body = `<div class="brands">${lines(d.extra).map(x => `<div>${esc(x)}</div>`).join("")}</div>`;
    else body = `<ol class="steps">${pairs(d.extra).map(([h, r]) => `<li><h3>${esc(h)}</h3><p>${esc(r)}</p></li>`).join("")}</ol>`;
    extra = `<section class="page extra alt"><div class="in"><div class="sh"><h2>${esc(d.extraTitle || "More")}</h2>${d.extraIntro ? `<p>${esc(d.extraIntro)}</p>` : ""}</div>${body}</div></section>`;
  }

  const linkFor = (h, r) => { const v = r.trim(); if (/mail/i.test(h) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "mailto:" + v; if (/phone|mobile|call/i.test(h) && v.replace(/[^\d+]/g, "").length >= 6) return "tel:" + v.replace(/[^\d+]/g, ""); if (/address|visit|location|office|studio|chamber/i.test(h) && v.length > 6) return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(v); return ""; };
  const contactRows = pairs(d.contact).map(([h, r]) => { const u = linkFor(h, r); return `<div class="crow">${ico(/phone|mobile|call/i.test(h) ? "phone" : /mail/i.test(h) ? "mail" : /address|visit|location|office|studio|chamber/i.test(h) ? "pin" : "dot")}<div><small>${esc(h)}</small>${u ? `<a href="${esc(u)}"${u.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${esc(r)}</a>` : esc(r)}</div></div>`; }).join("");
  const phone = (pairs(d.contact).find(([h]) => /phone|mobile|call/i.test(h)) || [])[1];
  const tel = phone && phone.replace(/[^\d+]/g, "").length >= 6 ? `<a class="btn" href="tel:${esc(phone.replace(/[^\d+]/g, ""))}">${ico("phone")}Call now</a>` : "";
  const email = (pairs(d.contact).find(([h, r]) => /mail/i.test(h) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.trim())) || [])[1];
  const mailBtn = email && (fam === "lw" || fam === "nw") ? `<a class="btn ghost" href="mailto:${esc(email.trim())}">${ico("mail")}Email us</a>` : "";
  const disc = fam === "lw" && lines(d.disclaimer).length && !d.hideDisclaimer && !d._edit ? `<div class="disc" role="dialog" aria-modal="true" aria-label="Disclaimer"><div class="dbox"><h3>${esc(d.disclaimerTitle || "Disclaimer")}</h3><p>${esc(d.disclaimer)}</p><button class="btn" onclick="this.closest('.disc').remove()">I agree${ico("arrow")}</button></div></div>` : "";
  const wa = waLink(d) ? `<a class="btn ghost" href="${waLink(d)}" target="_blank" rel="noopener">WhatsApp us</a>` : "";
  const soc = socials(d).map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join("");

  return `<div class="psite ${type}${fam === "nw" ? " nw" : ""}${cls}" data-page="${page}"${style}>
${d.announce ? `<div class="ann">${esc(d.announce)}</div>` : ""}
<nav><span class="brand">${logo}${esc(d.name)}</span>${nav}<button class="navcta" ${go("contact")}>${cta}</button></nav>${fam === "nw" ? tick : ""}
${fam === "nw" ? `<section class="page home nwfront"><div class="in">
<div class="mast"><div class="mtop"><span>${esc(d.edition || "")}</span><span>${esc(d.tagline || "")}</span></div><h1 class="mname">${logo ? `<img class="mlogo" src="${pic(d.logo)}" alt="">` : ""}${esc(d.name)}</h1></div>
<div class="secs">${secNames.map(x => `<button ${go("services")}>${esc(x)}</button>`).join("")}</div>
<div class="front"><div class="lead">${pic(d.heroImg) ? `<img class="story-art" src="${pic(d.heroImg)}" alt="">` : storyArt(d.leadSection || "Top story", true)}<span class="kick">${esc(d.leadSection || "Top story")}</span><h2>${esc(d.title)}</h2><p>${esc(d.intro)}</p></div><div class="side">${stories.slice(0, 3).map(x => storyCard(x, false)).join("")}</div></div>
<div class="sgrid">${stories.slice(3, 9).map(x => storyCard(x, true)).join("")}</div>
</div></section>` : `<section class="page home hero"><div class="in"><div>${open}${d.tagline ? `<span class="eyebrow">${esc(d.tagline)}</span>` : ""}<h1>${esc(d.title)}</h1><p>${esc(d.intro)}</p><div class="btns"><button class="btn" ${go("contact")}>${cta}${ico("arrow")}</button><button class="btn ghost" ${go("services")}>${label(d, "services")}</button></div></div><div class="art${pic(d.heroImg) ? " img" : ""}">${art}</div></div><div class="in sti">${stats}</div></section>`}
${fam === "nw" ? "" : tick}
<section class="page about"><div class="in"><div class="split"><div><h2>${esc(d.aboutTitle)}</h2>${pic(d.aboutImg) ? `<img class="aimg" src="${pic(d.aboutImg)}" alt="">` : ""}</div><p>${esc(d.about)}</p></div>${why}</div></section>
<section class="page services alt"><div class="in"><div class="sh"><h2>${esc(d.servicesTitle)}</h2>${d.servicesIntro ? `<p>${esc(d.servicesIntro)}</p>` : ""}</div>${services}${faq}</div></section>
<section class="page gallery"><div class="in"><div class="sh"><h2>${esc(d.galleryTitle)}</h2></div>${gal}</div></section>
${extra}
<section class="page home band"><div class="in"><h2>${esc(d.bandTitle || "Ready when you are")}</h2><button class="btn" ${go("contact")}>${cta}${ico("arrow")}</button></div></section>
<section class="page contact"><div class="in"><div class="split"><div><h2>${esc(d.contactTitle)}</h2><div class="rows">${contactRows}</div><div class="btns">${tel}${mailBtn}${wa}</div></div>${d.hideHours ? "" : `<div class="hours"><h3>Working hours</h3><p>${esc(d.hours)}</p></div>`}</div></div></section>
<footer><div class="in"><div class="fgrid"><div><div class="brand">${esc(d.name)}</div>${d.tagline ? `<p class="ftag">${esc(d.tagline)}</p>` : ""}<p>${esc(d.footerAbout || d.intro)}</p></div><div><h4>Pages</h4><div class="fl">${P.map(p => `<button ${go(p)}>${label(d, p)}</button>`).join("")}</div></div><div><h4>Contact</h4><div class="fl">${pairs(d.contact).map(([, r]) => `<span>${esc(r)}</span>`).join("")}</div></div>${soc ? `<div><h4>Follow</h4><div class="fl">${soc}</div></div>` : ""}</div><div class="fbot"><span>© ${esc(d.name)}</span>${d.footerNote ? `<p>${esc(d.footerNote)}</p>` : ""}</div></div></footer>
${waButton(d)}${disc}
</div>`;
}

export function siteHtml(d, type, page = "home"){
  if (designs[type] && DEV_PAGES[designs[type].family]) return devHtml(d, type, page);
  if (designs[type]) return proHtml(d, type, page);
  // Original six templates: same markup as before. New bits appear only when switched on.
  const cards = lines(d.list).map(x => { const [h,...r] = x.split(":"); return `<div class="card"><h3>${esc(h)}</h3><p>${esc(r.join(":").trim())}</p></div>`; }).join("");
  const boxes = v => lines(v).map(x => { const [h,...r] = x.split(":"); return `<div class="card"><h3>${esc(h)}</h3><p>${esc(r.join(":").trim())}</p></div>`; }).join("");
  const stats = lines(d.stats).map(x => `<div class="card">${esc(x)}</div>`).join("");
  const faq = lines(d.faq).map(x => { const i = x.indexOf("?") + 1; return `<details><summary>${esc(i ? x.slice(0,i) : x)}</summary><p>${esc(i ? x.slice(i).trim() : "")}</p></details>`; }).join("");
  const pic = v => String(v || "").startsWith("data:image/") ? esc(v) : "";
  const al = k => ["left","center","right"].includes(d[k + "Align"]) ? ` al-${d[k + "Align"]}` : "";
  const tiles = (d.photos || []).map(x => pic(x.img) ? `<figure><img src="${pic(x.img)}" alt="${esc(x.cap)}"><figcaption>${esc(x.cap)}</figcaption></figure>` : `<div class="tile">${esc(x.cap)}</div>`).join("");
  const logo = pic(d.logo) ? `<img class="logo" src="${pic(d.logo)}" alt="">` : "";
  const P = ["home","about","services","gallery"].concat(extraOn(d) ? ["extra"] : [], ["contact"]);
  const nav = P.map(p => `<button data-go="${p}" ${go(p)}>${label(d, p)}</button>`).join("");
  const {cls, style} = styleOpts(d, false);
  const soc = socials(d).map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join("");
  return `<div class="site ${type}${cls}" data-page="${page}"${style}>
    ${d.announce ? `<div class="ann">${esc(d.announce)}</div>` : ""}<nav><span class="brand">${logo}${esc(d.name)}</span>${nav}</nav>
    <section class="page home"><div class="banner"><h2 class="${al("title")}">${esc(d.title)}</h2><p>${esc(d.intro)}</p><button class="cta" ${go("contact")}>${esc(d.ctaText || "Contact us")}</button></div>${d.hideStats ? "" : `<div class="grid stats">${stats}</div>`}</section>
    <section class="page about"><h2 class="${al("aboutTitle")}">${esc(d.aboutTitle)}</h2><p>${esc(d.about)}</p>${d.hideWhy ? "" : `<h3 class="sub${al("aboutTitle")}">Why choose us</h3><div class="grid">${boxes(d.why)}</div>`}</section>
    <section class="page services"><h2 class="${al("servicesTitle")}">${esc(d.servicesTitle)}</h2><div class="grid">${cards}</div>${d.hideFaq ? "" : `<div class="faq"><h3 class="sub${al("servicesTitle")}">Common questions</h3>${faq}</div>`}</section>
    <section class="page gallery"><h2 class="${al("galleryTitle")}">${esc(d.galleryTitle)}</h2><div class="grid">${tiles}</div></section>
    ${extraOn(d) ? legacyExtra(d) : ""}<section class="page contact"><h2 class="${al("contactTitle")}">${esc(d.contactTitle)}</h2><div class="grid"><div class="card"><h3>Reach us</h3><p>${esc(d.contact)}</p></div>${d.hideHours ? "" : `<div class="card"><h3>Working hours</h3><p>${esc(d.hours)}</p></div>`}</div></section>
    <footer>${esc(d.name)}${soc ? `<span class="soc">${soc}</span>` : ""}</footer>${waButton(d)}
  </div>`;
}
