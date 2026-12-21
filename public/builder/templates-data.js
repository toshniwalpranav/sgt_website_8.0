// Sample content for the six templates (business, shop, portfolio, restaurant, clinic, school).
// Extracted from public/builder/index.html. Use with render.js:
//   import { css, siteHtml } from "./render.js"
//   import { templates } from "./templates-data.js"
//   document.body.innerHTML = siteHtml(templates.shop, "shop", "home")
//   (add <style>${css}</style> to the page)
const make = (name,title,intro,about,list,photos,contact) => ({name,title,intro,aboutTitle:"About us",about,servicesTitle:"What we offer",list,galleryTitle:"Our work",photos,contactTitle:"Get in touch",contact});
const templates = {
  business: make("Your Company","Reliable service for your business","Tell visitors what you do and why they should call you.","Write about your company, team and experience.","Consulting: Advice that fits your needs\nInstallation: Quick and careful setup\nSupport: Help when you need it","Office\nTeam\nProject site","Phone: 00000 00000\nEmail: hello@example.com"),
  shop: make("Your Shop","Fresh items at fair prices","Tell customers what you sell.","Write about your shop and opening hours.","Product one: Short detail\nProduct two: Short detail\nProduct three: Short detail","New arrivals\nBest sellers\nOur store","Phone: 00000 00000\nAddress: Your street, your city"),
  portfolio: make("Your Name","I design and build useful things","Say who you are in one or two lines.","Write about your skills and experience.","Design: Clear and simple layouts\nDevelopment: Fast working websites\nMaintenance: Updates and fixes","Project one\nProject two\nProject three","Email: you@example.com")
};
templates.restaurant = make("Your Restaurant","Food made fresh every day","Tell guests about your food and your place.","Write your story, your chef and your speciality.","Lunch: Daily thali and combos\nDinner: Family dining\nCatering: Food for your events","Dining area\nSignature dish\nKitchen","Phone: 00000 00000\nAddress: Your street, your city");
templates.clinic = make("Your Clinic","Caring for your family’s health","Tell patients how you help and how to book a visit.","Write about your doctors and facilities.","Consultation: Meet our doctor\nHealth checkup: Regular screening\nVaccination: For all ages","Reception\nConsulting room\nOur team","Phone: 00000 00000\nAddress: Your street, your city");
templates.school = make("Your Institute","Learn skills that matter","Tell students about your courses.","Write about your teachers and teaching method.","Computer basics: For beginners\nProgramming: Build real projects\nSpoken English: Speak with confidence","Classroom\nComputer lab\nAnnual day","Phone: 00000 00000\nEmail: admissions@example.com");
for (const t of Object.values(templates)) Object.assign(t, {
  stats:"Friendly team\nQuick response\nFair prices",
  why:"Experience: Write what you know best\nQuality: Explain how you check your work\nSupport: Say how you help after the sale",
  faq:"How do I contact you? Use the details on the Contact page.\nWhat are your charges? Call us for a quote.",
  hours:"Monday to Saturday: 10:00 AM to 7:00 PM\nSunday: Closed"
});
for (const t of Object.values(templates)) { t.logo = ""; t.photos = lines0(t.photos).map(c => ({cap:c, img:""})); }
function lines0(s){ return String(s).split("\n"); }

// ---------------------------------------------------------------------------
// v2: nine industry designs. Sample text is written to be replaced by the customer.
// List fields use one item per line, "Title: detail". Stats use "Number: label".
// ---------------------------------------------------------------------------
const pro = o => Object.assign({
  logo:"", heroImg:"", aboutTitle:"About us", servicesTitle:"What we offer", galleryTitle:"Our work", contactTitle:"Get in touch",
  faq:"How do I contact you? Use the details on the Contact page.\nWhat are your charges? Call us for a quote.",
  hours:"Monday to Saturday: 10:00 AM to 7:00 PM\nSunday: Closed", extraOn:true
}, o, {photos: String(o.photos).split("\n").map(c => ({cap:c, img:""}))});

const caCommon = {
  contact:"Phone: 00000 00000\nEmail: office@example.com\nAddress: Office no., building, area, city",
  ticker:"GSTR-1: 11th of every month\nGSTR-3B: 20th of every month\nTDS payment: 7th of every month\nAdvance tax: 15 Jun, Sep, Dec, Mar\nITR (non-audit): 31 July",
  footerNote:"This website is for information only and is not an advertisement or solicitation of work. Firm registration no.: add yours.",
  faq:"Which documents do I need for my income tax return? Form 16, bank interest certificates, AIS and TIS, and proof of investments.\nCan you help if I have received a tax notice? Yes. Share the notice and we will explain what it means and the reply needed.\nDo you work with clients in other cities? Yes. Documents can be shared online and meetings held on video call."
};
templates["ca-ledger"] = pro({...caCommon,
  name:"Your Firm & Co.", title:"Tax, audit and compliance, done on time", ctaText:"Book a consultation",
  intro:"Chartered accountants for individuals, families and growing businesses. Say who you help and how to reach you.",
  stats:"20+: Years in practice\n1,000+: Returns filed each year\n4: Partners",
  aboutTitle:"A partner-led practice", about:"Write when the firm was set up, the partners’ qualifications and the kind of clients you serve.\n\nKeep it factual: ICAI guidelines do not allow words like best, leading or top.",
  why:"Partner review: A qualified CA checks every file before it is filed\nDue-date reminders: We message you before each deadline\nFees in writing: Agreed before work starts",
  servicesTitle:"Our services", servicesIntro:"Clear help for each part of your tax and compliance year.",
  list:"Income tax: Returns, notices and tax planning for individuals and firms\nGST: Registration, monthly returns and reconciliation\nAudit and assurance: Statutory, tax and internal audits\nCompany and LLP: Incorporation, ROC filings and annual compliance\nAccounting: Bookkeeping, payroll and monthly MIS\nAdvisory: Business structure and startup support",
  galleryTitle:"Inside our office", photos:"Reception\nMeeting room\nOur team",
  extraKind:"steps", extraTitle:"How we work", extraIntro:"Four simple steps from documents to acknowledgement.",
  extra:"Share documents: Upload them or send them on WhatsApp\nWe prepare: A CA prepares and checks your filing\nYou approve: Review the draft and ask questions\nFiled on time: You receive the acknowledgement copy",
  bandTitle:"A notice or a deadline coming up? Speak to a CA today.",
  menu:{about:"Firm", gallery:"Office", extra:"Process"}
});
templates["ca-clarity"] = pro({...caCommon,
  name:"Your Tax Desk", title:"Tax filing made simple for salaried people, freelancers and startups", ctaText:"Start my filing",
  intro:"Send your documents online, get a CA-checked return and a clear answer to every question.",
  stats:"48 hrs: Typical turnaround\nOnline: Share documents from anywhere\nCA-checked: Every return reviewed",
  aboutTitle:"Online first, CA always", about:"Write how your practice works online, who reviews the work and how clients reach you.",
  why:"Simple pricing: Fixed fees shown upfront\nOne contact: The same CA handles your file each year\nSecure sharing: Documents shared through a private link",
  servicesTitle:"What we file", servicesIntro:"Pick a service or ask us which one you need.",
  list:"Salaried ITR: Form 16, house rent, capital gains\nFreelancer ITR: Presumptive tax and books of account\nGST for small business: Registration and monthly returns\nStartup setup: Private limited or LLP registration\nTax notices: Replies to income tax and GST notices\nNRI taxation: Returns and lower TDS certificates",
  galleryTitle:"Our workspace", photos:"Office\nClient meeting\nTeam at work",
  extraKind:"pricing", extraTitle:"Simple fees", extraIntro:"Sample fees. Change them to your own.",
  extra:"Salaried: ₹999: One Form 16, Deductions and refund check, E-verification help\nBusiness: ₹2,999: Presumptive or regular books, Profit and loss review, Advance tax plan\nGST monthly: ₹1,499/mo: GSTR-1 and GSTR-3B, Purchase reconciliation, Due-date reminders",
  bandTitle:"Your return, filed without the stress.",
  menu:{extra:"Fees"}
});
templates["ca-advisory"] = pro({...caCommon,
  name:"Your Advisory LLP", title:"Advice for founders, boards and family businesses", ctaText:"Request a meeting",
  intro:"Audit, tax and transaction advisory from a team of chartered accountants.",
  stats:"30+: Years combined experience\n12: Sectors served\n3: Offices",
  aboutTitle:"The firm", about:"Write about the partners, the sectors you know and how you work with management and boards.",
  why:"Senior attention: Partners lead every engagement\nSector knowledge: Manufacturing, services and real estate\nConfidential: Strict data handling for every client",
  servicesTitle:"Practice areas",
  list:"Audit and assurance: Statutory and internal audit, IFC reviews\nDirect tax: Planning, assessments and appeals\nIndirect tax: GST advisory and litigation support\nTransaction advisory: Due diligence and valuations\nVirtual CFO: Budgets, MIS and board reporting\nInternational tax: Transfer pricing and cross-border structuring",
  galleryTitle:"Our offices", photos:"Head office\nBoard room\nTeam offsite",
  extraKind:"team", extraTitle:"Partners", extraIntro:"Add each partner with their qualification and area of practice.",
  extra:"Partner name: FCA, audit and assurance\nPartner name: FCA, direct tax\nPartner name: FCA, transaction advisory\nManager name: ACA, GST and compliance",
  bandTitle:"Planning a fundraise, acquisition or restructuring?",
  menu:{about:"Firm", services:"Practice", gallery:"Offices", extra:"Partners"}
});

templates["fa-atelier"] = pro({
  name:"Your Label", title:"Quiet clothes, made to last", ctaText:"Shop the collection",
  intro:"Small batches of linen and cotton, cut and sewn in our studio.",
  announce:"Free shipping on orders above ₹1,999",
  stats:"100%: Natural fibres\n7 days: Easy exchange\nFree: Alterations in store",
  aboutTitle:"Our story", about:"Tell the story of your label: who started it, what you believe about clothes and where they are made.",
  why:"Natural fabrics: Linen, cotton and wool only\nMade in small batches: Less waste, more care\nFree exchange: Within 7 days of delivery",
  servicesTitle:"The collection", servicesIntro:"Add your pieces with their prices.",
  list:"Linen overshirt: ₹3,490\nWide-leg trouser: ₹2,890\nSlip dress: ₹4,250\nCotton tee: ₹1,290",
  galleryTitle:"Lookbook", photos:"Summer edit\nIn the studio\nLinen story\nEveryday whites\nThe fitting room",
  ticker:"New summer edit\nFree shipping above ₹1,999\nMade in small batches\nExchange within 7 days",
  extraKind:"steps", extraTitle:"Made to measure", extraIntro:"Any piece, cut to your size.",
  extra:"Choose a piece: Pick any style from the collection\nShare measurements: Use our guide or visit the studio\nWe cut and sew: Ready in 10 to 14 days\nDelivered: With one free alteration",
  faq:"How do I choose my size? Each product has a size chart. Message us if you are between sizes.\nCan I exchange an item? Yes, within 7 days if it is unworn with tags.",
  contact:"Email: hello@example.com\nPhone: 00000 00000\nStudio: Street, area, city",
  hours:"Tuesday to Sunday: 11:00 AM to 8:00 PM\nMonday: Closed",
  bandTitle:"Come and try the new collection in the studio.",
  menu:{about:"Story", services:"Shop", gallery:"Lookbook", extra:"Made to measure", contact:"Visit"}
});
templates["fa-street"] = pro({
  name:"Your Brand", title:"Drop 07 is live", ctaText:"Shop the drop",
  intro:"Heavyweight tees, cargos and hoodies. Limited runs. When it is gone, it is gone.",
  stats:"240 GSM: Heavyweight cotton\n500: Pieces per drop\nCOD: Cash on delivery",
  aboutTitle:"Made for the street", about:"Say who started the brand, what inspires each drop and where it is made.",
  why:"Limited runs: No restocks, ever\nHeavy fabric: Built to last many washes\nFast dispatch: Ships within 48 hours",
  servicesTitle:"The drop",
  list:"Boxy tee 240 GSM: ₹1,199\nUtility cargo: ₹2,499\nZip hoodie: ₹2,799\nVarsity jacket: ₹4,999",
  galleryTitle:"Lookbook", photos:"Drop 07\nOn the street\nBehind the scenes\nCrew",
  ticker:"New drop every Friday\nFree shipping above ₹1,499\nCash on delivery\nLimited pieces",
  extraKind:"reviews", extraTitle:"From the crew", extraIntro:"Add real reviews from your customers.",
  extra:"Customer name: Paste a real review from a customer here.\nCustomer name: Reviews from your orders or Instagram messages work well.\nCustomer name: Keep each one short, one or two lines.",
  faq:"When is the next drop? Every Friday at 7 PM. Follow us on Instagram for alerts.\nDo you restock? No. Each design is made once.",
  contact:"Instagram: @yourbrand\nEmail: crew@example.com\nPhone: 00000 00000",
  hours:"Online orders: Open all day\nSupport: 11:00 AM to 7:00 PM",
  instagram:"yourbrand",
  bandTitle:"Next drop Friday, 7 PM",
  menu:{about:"Story", services:"Shop", gallery:"Lookbook", extra:"Reviews"}
});
templates["fa-handloom"] = pro({
  name:"Your Handloom", title:"Handwoven sarees and kurtas, straight from the loom", ctaText:"Explore the collection",
  intro:"Each piece is woven by hand by artisan families we work with directly.",
  announce:"Festive collection now in store",
  stats:"40+: Weaver families\n6: Weaving clusters\nHandmade: Every piece",
  aboutTitle:"From the loom to you", about:"Tell people about the weavers, the regions and the crafts behind your collection.",
  why:"Fair pay: Weavers are paid fairly and on time\nNatural dyes: Indigo, madder and turmeric\nOne of a kind: Small differences show the hand work",
  servicesTitle:"The collection",
  list:"Chanderi saree: ₹6,800\nIkat kurta: ₹2,450\nBlock-print dupatta: ₹1,350\nKhadi jacket: ₹3,200",
  galleryTitle:"Festive lookbook", photos:"At the loom\nFestive edit\nDyeing day\nOur store",
  ticker:"Festive collection\nHandwoven in India\nNatural dyes\nShips across India",
  extraKind:"team", extraTitle:"Our weavers", extraIntro:"Introduce the artisans and clusters you work with.",
  extra:"Artisan name: Chanderi, Madhya Pradesh\nArtisan name: Pochampally, Telangana\nArtisan name: Bagru, Rajasthan\nArtisan name: Phulia, West Bengal",
  faq:"How should I wash handloom? Gentle hand wash in cold water, or dry clean for silk.\nWhy are there small irregularities? They are a sign the fabric was woven by hand.",
  contact:"Phone: 00000 00000\nEmail: namaste@example.com\nStore: Street, area, city",
  bandTitle:"Visit our store for the festive collection.",
  menu:{about:"Our craft", services:"Shop", gallery:"Lookbook", extra:"Weavers"}
});

const hwCommon = {
  contact:"Phone: 00000 00000\nEmail: sales@example.com\nAddress: Shop no., main road, city",
  hours:"Monday to Saturday: 9:00 AM to 8:30 PM\nSunday: 10:00 AM to 2:00 PM",
  faq:"Do you deliver? Yes, same-day delivery within the city for orders placed before 2 PM.\nDo you give trade prices? Yes. Contractors and builders can ask for a trade account."
};
templates["hw-workshop"] = pro({...hwCommon,
  name:"Your Hardware", title:"Tools, fittings and paint for every job", ctaText:"Get a quote",
  intro:"Power tools, hand tools, plumbing, electricals and paint under one roof. Trade prices for contractors.",
  stats:"5,000+: Products in stock\nSame day: City delivery\nTrade: Contractor pricing",
  aboutTitle:"Serving builders and homes", about:"Write when the shop started, who runs it and what makes customers come back.",
  why:"Genuine products: Bought from authorised dealers\nExpert advice: Staff who know the trade\nDelivery: Straight to your site",
  servicesTitle:"Shop by category",
  list:"Power tools: Drills, grinders and saws\nHand tools: Spanners, hammers and measuring tools\nPlumbing: Pipes, fittings and taps\nElectricals: Wires, switches and MCBs\nPaints: Interior, exterior and primers\nFasteners: Screws, anchors and bolts",
  galleryTitle:"Our store", photos:"Store front\nPower tool counter\nPaint mixing\nWarehouse",
  ticker:"Power tools\nHand tools\nPlumbing\nElectricals\nPaints\nFasteners\nSafety gear",
  extraKind:"brands", extraTitle:"Brands we stock", extraIntro:"Add the brands you are authorised to sell.",
  extra:"Brand one\nBrand two\nBrand three\nBrand four\nBrand five\nBrand six",
  bandTitle:"Send your list on WhatsApp. Get a quote in an hour.",
  menu:{services:"Products", gallery:"Store", extra:"Brands"}
});
templates["hw-prosupply"] = pro({...hwCommon,
  name:"Your Supply Co.", title:"Industrial and site supplies, delivered", ctaText:"Request a quote",
  intro:"Bulk tools, fasteners, safety gear and electricals for contractors, factories and builders.",
  stats:"10,000+: Items listed\n24 hrs: Quote turnaround\nGST: Invoices on every order",
  aboutTitle:"A supply partner for your projects", about:"Write about your warehouse, the sectors you supply and how you handle bulk orders.",
  why:"Bulk pricing: Better rates as quantities grow\nCredit terms: For regular trade accounts\nSite delivery: On time, to your location",
  servicesTitle:"Product range", servicesIntro:"Ask for a full catalogue on WhatsApp.",
  list:"Power tools: Industrial drills, breakers and cutters\nFasteners: Anchors, bolts and screws in bulk\nSafety gear: Helmets, gloves, shoes and harnesses\nElectricals: Cables, panels and fittings\nPlumbing: CPVC, GI and fittings\nMeasuring: Levels, tapes and laser tools",
  galleryTitle:"Warehouse", photos:"Warehouse\nLoading bay\nSite delivery",
  ticker:"Bulk orders\nGST invoices\nCredit for trade accounts\nSite delivery",
  extraKind:"steps", extraTitle:"How bulk orders work",
  extra:"Send your list: WhatsApp or email your BOQ\nGet a quote: Within 24 hours\nConfirm: Approve the quote and payment terms\nDelivered: Straight to your site",
  bandTitle:"Have a BOQ ready? Get a quote within 24 hours.",
  menu:{services:"Products", gallery:"Warehouse", extra:"Bulk orders"}
});
templates["hw-toolbox"] = pro({...hwCommon,
  name:"Your Tool Store", title:"Your neighbourhood hardware store", ctaText:"Call the store",
  intro:"From a single screw to a full kitchen fitting. Friendly help for every home repair.",
  stats:"Open 7 days: Including Sunday mornings\nFree: Paint tinting\nHome: Delivery nearby",
  aboutTitle:"A family store", about:"Write about your family, how long the store has been open and the people who help customers.",
  why:"Help that knows: We tell you exactly what you need\nSmall quantities: Buy just one if that is all you need\nFree advice: For any home repair",
  servicesTitle:"What you'll find",
  list:"Hand tools: For every home toolkit\nPaints: Any colour, tinted in store\nPlumbing: Taps, pipes and fittings\nElectricals: Bulbs, switches and wires\nFasteners: Screws, nails and anchors\nGarden: Hoses, pots and tools",
  galleryTitle:"Our store", photos:"Store front\nPaint corner\nTool wall",
  ticker:"Paints\nHand tools\nPlumbing\nElectricals\nGarden",
  extraKind:"pricing", extraTitle:"Store services", extraIntro:"Sample prices. Change them to your own.",
  extra:"Key cutting: ₹40: Most house keys, Padlock keys, Ready in 5 minutes\nPaint tinting: Free: Any shade, With paint purchase, Colour matching\nTool rental: ₹300/day: Drills and ladders, Tile cutters, Deposit needed",
  bandTitle:"Not sure what you need? Bring a photo, we'll help.",
  menu:{services:"Products", gallery:"Store", extra:"Services"}
});

// ---------------------------------------------------------------------------
// v3: three law firm designs. Sample text follows Bar Council of India rules:
// no words like best/top/leading, no client reviews, no promised results.
// ---------------------------------------------------------------------------
const lwCommon = {
  extraOn:false,
  contact:"Phone: 00000 00000\nEmail: yourfirm@gmail.com\nOffice: Chamber no., building, area, city",
  hours:"Monday to Saturday: 10:30 AM to 7:00 PM\nSunday: By appointment",
  ticker:"Supreme Court of India\nHigh Court\nDistrict and Sessions Courts\nNCLT and NCLAT\nConsumer Commissions\nArbitral Tribunals",
  disclaimerTitle:"Disclaimer",
  disclaimer:"The Bar Council of India does not permit advocates to advertise or solicit work. By clicking \"I agree\" you confirm that you are seeking information about the firm on your own, and that no one from the firm has contacted you to solicit work.\n\nThe content of this website is for information only and is not legal advice. Reading it or contacting the firm does not create a lawyer-client relationship.",
  footerNote:"Enrolled with the Bar Council of your state. Enrolment no.: add yours. This website is for information only and is not an advertisement or solicitation of work.",
  faq:"How do I book a consultation? Call or email us with a short note about your matter. We will confirm a time for an in-person or video meeting.\nWhat should I bring to the first meeting? Any notices, agreements, court papers and a short timeline of events.\nIs what I share kept confidential? Yes. Everything you tell your advocate is kept confidential.\nHow are fees decided? Fees depend on the matter and are agreed in writing before work starts."
};
templates["lw-chambers"] = pro({...lwCommon,
  name:"Your Name & Associates", tagline:"Advocates & Legal Consultants", title:"Considered counsel in courts, boardrooms and families", ctaText:"Book a consultation",
  intro:"A law practice for individuals and businesses. Say which courts you appear in and the kinds of matters you handle.",
  stats:"25+: Years at the Bar\n6: Advocates\n3: Courts we appear in regularly",
  aboutTitle:"About the chambers", about:"Write when the practice was founded, the founder's qualifications and enrolment year, and the courts and forums where the team appears.\n\nKeep it factual. Bar Council rules do not allow words like best, top or leading.",
  why:"Partner-led: A senior advocate leads every matter\nConfidential: What you share stays within the chambers\nClear fees: Agreed in writing before work starts",
  servicesTitle:"Practice areas", servicesIntro:"Each matter is handled by an advocate who works in that area every day.",
  list:"Civil litigation: Suits, injunctions, recovery and appeals\nCriminal law: Bail, trials, quashing petitions and appeals\nFamily law: Divorce, custody, maintenance and mediation\nProperty and real estate: Title checks, RERA and tenancy disputes\nCorporate and commercial: Contracts, company law and compliance\nArbitration: Domestic arbitration and enforcement",
  galleryTitle:"Our advocates", photos:"Advocate name: Founding partner, civil and commercial\nAdvocate name: Partner, criminal law\nAdvocate name: Associate, family law\nAdvocate name: Associate, property and RERA",
  extraKind:"steps", extraTitle:"How we work", extraIntro:"What to expect from the first call to the final order.",
  extra:"First meeting: Tell us about your matter in confidence\nCase review: We study the papers and explain your options\nStrategy and fees: A clear plan and a written fee note\nRepresentation: We draft, file and appear for you",
  bandTitle:"Have a notice, dispute or deal to discuss? Speak with an advocate.",
  menu:{about:"Chambers", services:"Practice", gallery:"Advocates", extra:"Process"}
});
templates["lw-counsel"] = pro({...lwCommon,
  name:"Your Law Firm LLP", tagline:"Corporate & Commercial Law", title:"Legal advice that keeps your business moving", ctaText:"Speak to a lawyer",
  intro:"Contracts, compliance and disputes for startups, SMEs and family businesses. Say which sectors you know.",
  stats:"400+: Contracts reviewed a year\n12: Sectors advised\n48 hrs: Typical first response",
  aboutTitle:"Our firm", about:"Write about the partners, where they trained, the sectors you advise and how you work with in-house teams.",
  why:"Business language: Advice you can act on, without jargon\nFixed-fee options: For contracts and routine compliance\nConfidential: Strict handling of client documents",
  servicesTitle:"What we do", servicesIntro:"Pick an area or call us to ask who handles your matter.",
  list:"Startup and company law: Incorporation, shareholder agreements and ESOPs\nContracts: Drafting and review of commercial agreements\nEmployment law: Policies, contracts and workplace investigations\nIntellectual property: Trademark filing, copyright and licensing\nDisputes and arbitration: Commercial suits and arbitration\nBanking and insolvency: Recovery, IBC and NCLT matters",
  galleryTitle:"Our team", photos:"Lawyer name: Managing partner, corporate law\nLawyer name: Partner, disputes\nLawyer name: Senior associate, IP\nLawyer name: Associate, employment law",
  extraKind:"pricing", extraTitle:"Fixed-fee services", extraIntro:"Sample fees. Change them to your own, or switch this page off.",
  extra:"Contract review: ₹7,500: One agreement up to 15 pages, Marked-up draft, One call to explain\nTrademark filing: ₹9,999: Search report, One class, Filing and tracking\nStartup legal pack: ₹49,999: Founders agreement, Employment contracts, Website terms and privacy policy",
  bandTitle:"Signing something important this week? Have it reviewed first.",
  menu:{about:"Firm", services:"Practice", gallery:"Team", extra:"Fees"}
});
templates["lw-noir"] = pro({...lwCommon,
  name:"Your Name, Advocate", tagline:"Advocate, High Court", title:"Steady representation when it matters most", ctaText:"Request a meeting",
  intro:"Trial and appellate practice in criminal and civil matters. Write one or two lines about yourself and your courts.",
  stats:"18: Years of practice\n2: High Court benches\n1: Point of contact, always",
  aboutTitle:"The advocate", about:"Write your enrolment year, education, the courts where you appear and the kind of matters you take on.\n\nAdd a photo of yourself next to this text from the editor.",
  why:"Personal attention: You speak to the advocate, not an assistant\nPrepared for court: Every hearing is prepared in detail\nDiscreet: Your matter is never discussed outside the chambers",
  servicesTitle:"Areas of practice",
  list:"Criminal trials and appeals: Sessions trials, bail and appeals\nWhite-collar matters: Economic offences and investigations\nWrit petitions: Constitutional and service matters\nCivil appeals: First and second appeals, revisions\nCheque bounce: Section 138 complaints and defence\nConsumer disputes: Complaints before consumer commissions",
  galleryTitle:"Chambers", photos:"Advocate name: Advocate, High Court\nAssociate name: Associate advocate\nAssociate name: Junior advocate",
  extraKind:"steps", extraTitle:"Your first meeting", extraIntro:"A simple, private first step.",
  extra:"Call or email: Share a short note about your matter\nMeet in chambers: Or on a video call if you prefer\nPlan the next step: You leave with clear options and a fee note",
  bandTitle:"A hearing coming up? Let's prepare together.",
  menu:{about:"Advocate", services:"Practice", gallery:"Chambers", extra:"Meeting"}
});

// ---------------------------------------------------------------------------
// v3: three newspaper designs. Stories are one per line: "Section: Headline: Short summary".
// The first three stories sit beside the lead story, the next six below it.
// ---------------------------------------------------------------------------
const nwCommon = {
  hideStats:true, extraOn:true, tickerLabel:"Breaking",
  servicesTitle:"All stories", servicesIntro:"Every story, grouped by section.",
  galleryTitle:"Photo stories", photos:"Monsoon morning at the ghats\nMarket day\nMatch night\nFestival lights",
  aboutTitle:"About the paper",
  why:"Fact-checked: Every story is checked by a second editor\nIndependent: No paid news, clearly marked advertising\nCorrections: Mistakes are corrected and noted openly",
  faq:"How do I send a news tip? Email the newsroom or send a WhatsApp message. We keep sources confidential.\nHow do I advertise? Email our advertising desk for rates and dates.\nHow do I report a mistake? Write to the corrections email with the story link.",
  contact:"Newsroom: 00000 00000\nEmail: newsdesk@gmail.com\nAdvertising: ads@example.com\nOffice: Press building, area, city",
  hours:"Newsroom: Open all day\nOffice: Monday to Saturday, 10:00 AM to 6:00 PM",
  extraKind:"pricing", extraTitle:"Subscribe", extraIntro:"Sample prices. Change them to your own.",
  extra:"Digital: ₹99/month: Full website access, Daily e-paper, Morning newsletter\nPrint + Digital: ₹349/month: Home delivery, Everything in Digital, Sunday magazine\nStudent: ₹49/month: Full website access, Valid college ID needed",
  footerNote:"All stories, photos and graphics © the publisher. Registered with RNI: add your number.",
  menu:{services:"Sections", gallery:"Photos", extra:"Subscribe", contact:"Contact us"}
};
const nwStories = "India: Monsoon session opens with fresh push on rail safety bill: Deadlines for automatic signalling on busy corridors\nWorld: Climate talks end with deal on adaptation finance: Funds for vulnerable coastal nations to double\nSports: Late goal sends city club into cup semi-final: An 89th-minute header settles a tense quarter-final\nBusiness: Small lenders see record demand for gold loans: Rural borrowing rises as harvest incomes lag\nTech: City launches free public Wi-Fi at 200 bus stops: First phase of a wider smart-transit plan\nOpinion: Our libraries deserve longer hours, not shorter: Reading rooms are the last free indoor public space\nCity: Heritage street gets a pedestrian-only Sunday: Traders split over the weekly car-free trial\nBusiness: Startup funding slows for third straight quarter: Late-stage rounds hit hardest\nSports: School athletes qualify for national meet: Four sprinters and a relay team selected";
templates["nw-broadsheet"] = pro({...nwCommon,
  name:"The Morning Ledger", tagline:"Independent news, every morning", edition:"City edition",
  title:"City budget doubles spending on public schools", leadSection:"City",
  intro:"The council approved new classrooms, libraries and school buses for every ward. Write the first lines of your top story here.",
  ticker:"Climate talks end with deal on adaptation finance\nCity club through to cup semi-final\nPublic Wi-Fi now at 200 bus stops",
  list:nwStories, ctaText:"Subscribe",
  about:"Write when the paper was founded, who runs it, the area it covers and how readers can reach the newsroom.",
  bandTitle:"Get the morning briefing: top five stories at 6 am.",
  announce:""
});
templates["nw-daily"] = pro({...nwCommon,
  name:"CityPulse News", tagline:"Live news for your city", edition:"Updated through the day",
  title:"Heavy rain alert: schools closed tomorrow, trains running late", leadSection:"Live",
  intro:"The weather office has issued an orange alert for the next 24 hours. Write the first lines of your top story here.",
  ticker:"Orange alert for 24 hours\nLocal trains running 15 minutes late\nHelpline: 1916 for waterlogging",
  list:nwStories, ctaText:"Get the app",
  about:"Write who you are, how your digital newsroom works and how often stories are updated.",
  bandTitle:"Breaking news on WhatsApp. Join our channel.",
  menu:{...nwCommon.menu, about:"About us"}
});
templates["nw-local"] = pro({...nwCommon,
  name:"Riverside Weekly", tagline:"News from our town, every Friday", edition:"Issue 214",
  title:"New bridge to open before Diwali, says municipal council", leadSection:"Town",
  intro:"The 400-metre bridge will cut the trip to the market by half. Write the first lines of your top story here.",
  ticker:"Bridge opening date announced\nWeekly market moves to Sunday\nBlood donation camp on Saturday",
  list:"Town: Weekly market moves to Sunday mornings: Traders welcome the change\nSchools: Science fair winners head to district round: Three projects selected\nPeople: Meet the postman who has walked 40,000 km: 32 years on the same route\nEvents: Blood donation camp at the community hall: Saturday, 9 AM to 2 PM\nSports: Cricket league final draws record crowd: Riverside XI win by 12 runs\nNotices: Water supply cut on Tuesday: Pipeline repair in wards 3 to 6",
  ctaText:"Send us your news",
  about:"Write how long the paper has served the town, who puts it together and where it is sold.",
  bandTitle:"Have a story from our town? Send it to us.",
  extraKind:"steps", extraTitle:"Send us your news", extraIntro:"Anyone in town can share a story.",
  extra:"Write to us: Email or WhatsApp a few lines and a photo\nWe check: An editor calls you to confirm the details\nIt's printed: Your story appears in Friday's paper",
  menu:{...nwCommon.menu, extra:"Send news"}
});

// v3: products (clothing), categories (hardware) and stories (newspaper) as rows with their own photo.
for (const [k, t] of Object.entries(templates)) {
  const f = k.slice(0, 3);
  const rows = String(t.list || "").split("\n").filter(x => x.trim()).map(x => x.split(":").map(y => y.trim()));
  if (f === "fa-") t.items = rows.map(([name, ...r], i) => ({name, price:r.join(":"), old:"", tag:i === 0 ? "New" : "", note:"", img:""}));
  if (f === "hw-") t.items = rows.map(([name, ...r]) => ({name, detail:r.join(":"), img:""}));
  if (f === "nw-") t.items = rows.map(([sec, h, ...r]) => ({sec, h, r:r.join(":"), img:""}));
}


// v4: Temple and Gaushala. Every text box has a Hindi twin (key + "Hi"), lines in the same order.
templates["tm-mandir"] = {
  lang:"en", name:"Shri Ganesh Mandir", nameHi:"श्री गणेश मंदिर",
  tagline:"Since 1878 · Open to all devotees", taglineHi:"सन् 1878 से · सभी भक्तों के लिए खुला",
  title:"Come for darshan, stay for peace", titleHi:"दर्शन के लिए आइए, शांति साथ ले जाइए",
  intro:"Write a few lines about your temple: the deity, how old it is and what devotees feel when they visit.", introHi:"अपने मंदिर के बारे में कुछ पंक्तियाँ लिखें: देवता, मंदिर कितना पुराना है और दर्शन से भक्तों को क्या अनुभव होता है।",
  ticker:"Ganesh Chaturthi: 10 days of special puja\nAnnadan every Sunday, 12 noon\nNew darshan timings from 1 March", tickerHi:"गणेश चतुर्थी: 10 दिन विशेष पूजा\nहर रविवार दोपहर 12 बजे अन्नदान\n1 मार्च से दर्शन का नया समय",
  stats:"145+: Years of worship\n2,000+: Devotees every day\n12: Festivals a year", statsHi:"145+: वर्षों से पूजा\n2,000+: प्रतिदिन भक्त\n12: वार्षिक उत्सव",
  ctaText:"Donate", ctaTextHi:"दान करें",
  bandTitle:"Your offering keeps the lamps lit and the annadan running.", bandTitleHi:"आपका दान दीप जलाए रखता है और अन्नदान चलाता है।",
  aboutTitle:"About the temple", aboutTitleHi:"मंदिर का परिचय",
  about:"Write the story of the temple: who built it, the main deity, important rituals and the trust that looks after it today.", aboutHi:"मंदिर की कथा लिखें: किसने बनवाया, मुख्य देवता, प्रमुख अनुष्ठान और आज इसकी देखभाल करने वाला ट्रस्ट।",
  itemsTitle:"Our priests", itemsTitleHi:"हमारे पुजारी", itemsIntro:"", itemsIntroHi:"",
  items:[{name:"Pt. Ramesh Joshi", nameHi:"पं. रमेश जोशी", role:"Head priest, 30 years", roleHi:"मुख्य पुजारी, 30 वर्ष", img:""},{name:"Pt. Vinay Kulkarni", nameHi:"पं. विनय कुलकर्णी", role:"Abhishek and havan", roleHi:"अभिषेक और हवन", img:""},{name:"Pt. Suresh Pathak", nameHi:"पं. सुरेश पाठक", role:"Sanskar and vivah puja", roleHi:"संस्कार और विवाह पूजा", img:""}],
  darshanTitle:"Darshan and aarti", darshanTitleHi:"दर्शन और आरती", darshanIntro:"The temple is open every day of the year.", darshanIntroHi:"मंदिर वर्ष के हर दिन खुला रहता है।",
  timings:"Morning darshan: 5:30 AM – 12:30 PM\nAfternoon rest: 12:30 PM – 4:00 PM\nEvening darshan: 4:00 PM – 9:30 PM", timingsHi:"सुबह के दर्शन: सुबह 5:30 – दोपहर 12:30\nविश्राम: दोपहर 12:30 – शाम 4:00\nशाम के दर्शन: शाम 4:00 – रात 9:30",
  aartiTitle:"Aarti timings", aartiTitleHi:"आरती का समय",
  aarti:"Kakad aarti: 5:30 AM\nMadhyan aarti: 12:00 PM\nSandhya aarti: 7:00 PM\nShej aarti: 9:15 PM", aartiHi:"काकड़ आरती: सुबह 5:30\nमध्यान्ह आरती: दोपहर 12:00\nसंध्या आरती: शाम 7:00\nशेज आरती: रात 9:15",
  darshanNote:"Please dress modestly and leave footwear at the counter near the gate. Mobile phones on silent inside the sanctum.", darshanNoteHi:"कृपया शालीन वस्त्र पहनें और जूते द्वार के पास काउंटर पर रखें। गर्भगृह में मोबाइल साइलेंट रखें।",
  servicesTitle:"Seva and puja", servicesTitleHi:"सेवा और पूजा", servicesIntro:"Book a puja for your family. Prices include samagri.", servicesIntroHi:"अपने परिवार के लिए पूजा बुक करें। मूल्य में सामग्री शामिल है।",
  list:"Abhishek: ₹501 · Every morning, 6–9 AM\nSatyanarayan puja: ₹2,100 · At the temple or your home\nGanesh havan: ₹5,100 · Two hours, with prasad\nNaivedya seva: ₹251 · Offered at madhyan aarti\nVivah puja: ₹11,000 · Call to discuss dates", listHi:"अभिषेक: ₹501 · प्रतिदिन सुबह 6–9\nसत्यनारायण पूजा: ₹2,100 · मंदिर में या आपके घर\nगणेश हवन: ₹5,100 · दो घंटे, प्रसाद सहित\nनैवेद्य सेवा: ₹251 · मध्यान्ह आरती में अर्पित\nविवाह पूजा: ₹11,000 · तारीख़ के लिए कॉल करें",
  annadanTitle:"Annadan", annadanTitleHi:"अन्नदान", annadan:"Every Sunday at 12 noon we serve a free meal to all. Sponsor a day's annadan for ₹5,001.", annadanHi:"हर रविवार दोपहर 12 बजे सभी को निःशुल्क भोजन। एक दिन का अन्नदान ₹5,001 में करवाएँ।",
  eventsTitle:"Festivals", eventsTitleHi:"उत्सव", eventsIntro:"Dates for this year. Write your own festivals and dates.", eventsIntroHi:"इस वर्ष की तिथियाँ। अपने उत्सव और तिथियाँ लिखें।",
  events:"Ganesh Chaturthi: 14 Sep · Ten days of puja and cultural programmes\nNavratri: 2 Oct · Garba every evening in the courtyard\nDiwali deepotsav: 20 Oct · 5,001 lamps around the temple\nMakar Sankranti: 14 Jan · Til-gul prasad for all", eventsHi:"गणेश चतुर्थी: 14 सितंबर · दस दिन पूजा और सांस्कृतिक कार्यक्रम\nनवरात्रि: 2 अक्टूबर · हर शाम प्रांगण में गरबा\nदीपोत्सव: 20 अक्टूबर · मंदिर के चारों ओर 5,001 दीप\nमकर संक्रांति: 14 जनवरी · सभी के लिए तिल-गुड़ प्रसाद",
  galleryTitle:"Gallery", galleryTitleHi:"गैलरी", galleryIntro:"", galleryIntroHi:"",
  photos:[{cap:"Main shrine", img:""},{cap:"Evening aarti", img:""},{cap:"Ganesh Chaturthi", img:""},{cap:"Temple courtyard", img:""},{cap:"Annadan", img:""},{cap:"Deepotsav", img:""}],
  donateTitle:"Donate to the temple", donateTitleHi:"मंदिर को दान करें", donateIntro:"Every rupee goes to daily puja, temple upkeep and annadan.", donateIntroHi:"हर रुपया दैनिक पूजा, मंदिर की देखभाल और अन्नदान में जाता है।",
  upi:"shriganeshmandir@upi", upiName:"Shri Ganesh Mandir Trust", qrImg:"",
  bank:"Account name: Shri Ganesh Mandir Trust\nBank: Your bank name\nAccount no.: 0000 0000 0000\nIFSC: ABCD0000000", bankHi:"खाते का नाम: Shri Ganesh Mandir Trust\nबैंक: Your bank name\nखाता संख्या: 0000 0000 0000\nIFSC: ABCD0000000",
  donateFor:"Daily puja: Flowers, lamps and naivedya for a day\nAnnadan: A Sunday meal for every devotee\nTemple repair: Upkeep of the 145-year-old shrine", donateForHi:"दैनिक पूजा: एक दिन के फूल, दीप और नैवेद्य\nअन्नदान: हर भक्त के लिए रविवार का भोजन\nमंदिर मरम्मत: 145 वर्ष पुराने मंदिर की देखभाल",
  donateNote:"Donations are eligible for tax benefit under section 80G. Write your trust's 80G number here.", donateNoteHi:"दान पर धारा 80G के तहत कर लाभ मिलता है। यहाँ अपने ट्रस्ट का 80G नंबर लिखें।",
  contactTitle:"Visit us", contactTitleHi:"हमसे मिलें", contactIntro:"", contactIntroHi:"",
  contact:"Phone: 00000 00000\nEmail: trust@example.com\nAddress: Temple Road, Your City, Maharashtra 411001", contactHi:"फ़ोन: 00000 00000\nईमेल: trust@example.com\nपता: मंदिर मार्ग, आपका शहर, महाराष्ट्र 411001",
  whatsapp:"", footerNote:"Shri Ganesh Mandir Trust · Reg. no. 0000", footerNoteHi:"श्री गणेश मंदिर ट्रस्ट · पंजीकरण सं. 0000",
  menu:{}, menuHi:{}
};
templates["gs-gauseva"] = {
  lang:"en", name:"Shri Krishna Gaushala", nameHi:"श्री कृष्ण गौशाला",
  tagline:"A home for 350 cows · Since 1994", taglineHi:"350 गायों का घर · सन् 1994 से",
  title:"Every cow here is cared for for life", titleHi:"यहाँ हर गाय की जीवनभर सेवा होती है",
  intro:"Write a few lines about your gaushala: where it is, how many cows you look after and why it started.", introHi:"अपनी गौशाला के बारे में कुछ पंक्तियाँ लिखें: कहाँ है, कितनी गायों की सेवा होती है और इसकी शुरुआत क्यों हुई।",
  ticker:"Gopashtami celebration on 9 Nov\nFree vet camp every first Sunday\nVolunteers welcome on weekends", tickerHi:"9 नवंबर को गोपाष्टमी उत्सव\nहर महीने के पहले रविवार निःशुल्क पशु चिकित्सा शिविर\nसप्ताहांत में सेवादारों का स्वागत है",
  stats:"350+: Cows in our care\n30 years: Of gau seva\n120: Rescued this year", statsHi:"350+: गायों की सेवा\n30 वर्ष: गौ सेवा के\n120: इस वर्ष बचाई गईं",
  ctaText:"Donate for gau seva", ctaTextHi:"गौ सेवा के लिए दान करें",
  bandTitle:"₹1,100 feeds one cow for a month. Give today.", bandTitleHi:"₹1,100 में एक गाय का एक महीने का चारा। आज ही दान करें।",
  aboutTitle:"About the gaushala", aboutTitleHi:"गौशाला का परिचय",
  about:"Write how the gaushala started, who runs it and how you care for old, sick and rescued cows.", aboutHi:"लिखें कि गौशाला कैसे शुरू हुई, कौन चलाता है और बूढ़ी, बीमार और बचाई गई गायों की देखभाल कैसे होती है।",
  whyTitle:"How we care for them", whyTitleHi:"हम सेवा कैसे करते हैं", whyIntro:"", whyIntroHi:"",
  why:"Fresh fodder: Green grass and dry fodder twice a day\nVet care: A doctor visits every week\nOpen space: Five acres to graze and rest\nNo selling: No cow is ever sold or sent away", whyHi:"ताज़ा चारा: दिन में दो बार हरा और सूखा चारा\nपशु चिकित्सा: हर सप्ताह डॉक्टर आते हैं\nखुली जगह: चरने और आराम के लिए पाँच एकड़\nकभी नहीं बेचतीं: किसी गाय को बेचा या भेजा नहीं जाता",
  itemsTitle:"Our cows", itemsTitleHi:"हमारी गायें", itemsIntro:"Meet a few of the cows who live here. Sponsor one to pay for her food and care.", itemsIntroHi:"यहाँ रहने वाली कुछ गायों से मिलें। किसी एक के चारे और देखभाल का ख़र्च उठाएँ।",
  items:[{name:"Gauri", nameHi:"गौरी", breed:"Gir · 8 years", breedHi:"गीर · 8 वर्ष", story:"Rescued from the highway in 2019. Gentle and loves children.", storyHi:"2019 में हाईवे से बचाई गई। शांत स्वभाव, बच्चों से प्रेम।", img:""},{name:"Kamdhenu", nameHi:"कामधेनु", breed:"Sahiwal · 12 years", breedHi:"साहीवाल · 12 वर्ष", story:"Our oldest cow. Retired, cared for with special feed.", storyHi:"हमारी सबसे बुज़ुर्ग गाय। विशेष आहार से देखभाल।", img:""},{name:"Nandini", nameHi:"नंदिनी", breed:"Tharparkar · 3 years", breedHi:"थारपारकर · 3 वर्ष", story:"Born at the gaushala. Playful and always first at feeding time.", storyHi:"गौशाला में जन्मी। चंचल और चारे के समय सबसे आगे।", img:""},{name:"Shyama", nameHi:"श्यामा", breed:"Desi · 6 years", breedHi:"देसी · 6 वर्ष", story:"Recovered from a leg injury with weekly vet care.", storyHi:"साप्ताहिक इलाज से पैर की चोट से ठीक हुई।", img:""}],
  adoptNote:"Sponsor a cow for ₹2,100 a month. You get a photo of her every month and can visit any time.", adoptNoteHi:"₹2,100 प्रति माह में एक गाय की सेवा लें। हर महीने उसकी फ़ोटो मिलेगी और आप कभी भी मिलने आ सकते हैं।",
  servicesTitle:"Gau seva", servicesTitleHi:"गौ सेवा", servicesIntro:"Choose a seva. We send a photo of your seva on WhatsApp.", servicesIntroHi:"एक सेवा चुनें। आपकी सेवा की फ़ोटो व्हाट्सऐप पर भेजी जाएगी।",
  list:"Green fodder for a day: ₹1,100 · Feeds every cow for one meal\nGud and chana: ₹501 · A treat on your special day\nMedicine fund: ₹2,100 · Vet visits and treatment\nSponsor a cow: ₹2,100 a month · Food and care for one cow\nShed repair: ₹11,000 · Roofs and water troughs", listHi:"एक दिन का हरा चारा: ₹1,100 · सभी गायों का एक समय का भोजन\nगुड़ और चना: ₹501 · आपके विशेष दिन पर\nदवा कोष: ₹2,100 · डॉक्टर और इलाज\nएक गाय की सेवा: ₹2,100 प्रति माह · एक गाय का चारा और देखभाल\nगौशाला मरम्मत: ₹11,000 · छत और पानी की कुंडियाँ",
  scheduleTitle:"Daily feeding and care", scheduleTitleHi:"दैनिक चारा और देखभाल", scheduleIntro:"", scheduleIntroHi:"",
  schedule:"5:30 AM: Cleaning of sheds and fresh water\n7:00 AM: Green fodder\n11:00 AM: Vet rounds and medicine\n3:00 PM: Dry fodder and grazing\n6:30 PM: Gau aarti and gud-chana", scheduleHi:"सुबह 5:30: गौशाला की सफ़ाई और ताज़ा पानी\nसुबह 7:00: हरा चारा\nसुबह 11:00: डॉक्टर का दौरा और दवा\nदोपहर 3:00: सूखा चारा और चराई\nशाम 6:30: गौ आरती और गुड़-चना",
  visitTitle:"Visit and volunteer", visitTitleHi:"दर्शन और सेवा", visitIntro:"Families and school groups are welcome. Feed the cows yourself at the feeding times.", visitIntroHi:"परिवारों और स्कूल समूहों का स्वागत है। चारे के समय स्वयं गायों को खिलाएँ।",
  timings:"Monday to Saturday: 7:00 AM – 6:30 PM\nSunday: 6:00 AM – 7:30 PM\nGau aarti: 6:30 PM daily", timingsHi:"सोमवार से शनिवार: सुबह 7:00 – शाम 6:30\nरविवार: सुबह 6:00 – शाम 7:30\nगौ आरती: प्रतिदिन शाम 6:30",
  volunteerTitle:"Become a volunteer", volunteerTitleHi:"सेवादार बनें", volunteerIntro:"Fill this in and we will call you to plan your first visit.", volunteerIntroHi:"यह भरें, हम आपको पहली बार आने की योजना के लिए कॉल करेंगे।",
  helpOptions:"Feeding and cleaning, Medical camp, Festival seva, Office and accounts, Photography", helpOptionsHi:"चारा और सफ़ाई, चिकित्सा शिविर, उत्सव सेवा, कार्यालय और हिसाब, फ़ोटोग्राफ़ी",
  galleryTitle:"Gallery", galleryTitleHi:"गैलरी", galleryIntro:"", galleryIntroHi:"",
  photos:[{cap:"Morning feeding", img:""},{cap:"Our sheds", img:""},{cap:"Gopashtami", img:""},{cap:"Vet camp", img:""},{cap:"Calves", img:""},{cap:"Volunteers", img:""}],
  donateTitle:"Donate for gau seva", donateTitleHi:"गौ सेवा के लिए दान", donateIntro:"Your gift pays for fodder, medicine and shelter.", donateIntroHi:"आपका दान चारा, दवा और आश्रय में लगता है।",
  upi:"krishnagaushala@upi", upiName:"Shri Krishna Gaushala Trust", qrImg:"",
  bank:"Account name: Shri Krishna Gaushala Trust\nBank: Your bank name\nAccount no.: 0000 0000 0000\nIFSC: ABCD0000000", bankHi:"खाते का नाम: Shri Krishna Gaushala Trust\nबैंक: Your bank name\nखाता संख्या: 0000 0000 0000\nIFSC: ABCD0000000",
  donateFor:"Fodder: ₹1,100 feeds every cow for one meal\nMedicine: ₹2,100 pays for a vet visit\nShelter: ₹11,000 repairs a shed", donateForHi:"चारा: ₹1,100 में सभी गायों का एक समय का भोजन\nदवा: ₹2,100 में डॉक्टर का एक दौरा\nआश्रय: ₹11,000 में एक शेड की मरम्मत",
  donateNote:"Donations are eligible for tax benefit under section 80G. Write your trust's 80G number here.", donateNoteHi:"दान पर धारा 80G के तहत कर लाभ मिलता है। यहाँ अपने ट्रस्ट का 80G नंबर लिखें।",
  contactTitle:"Find us", contactTitleHi:"हमसे मिलें", contactIntro:"", contactIntroHi:"",
  contact:"Phone: 00000 00000\nEmail: seva@example.com\nAddress: Gaushala Road, Your Village, Maharashtra 413001", contactHi:"फ़ोन: 00000 00000\nईमेल: seva@example.com\nपता: गौशाला मार्ग, आपका गाँव, महाराष्ट्र 413001",
  whatsapp:"", footerNote:"Shri Krishna Gaushala Trust · Reg. no. 0000", footerNoteHi:"श्री कृष्ण गौशाला ट्रस्ट · पंजीकरण सं. 0000",
  menu:{}, menuHi:{}
};

// Business types shown in the editor. The six original templates stay under "Other businesses".
const catalog = [
  {id:"ca", label:"CA & tax firm", items:["ca-ledger","ca-clarity","ca-advisory"]},
  {id:"fa", label:"Clothing brand", items:["fa-atelier","fa-street","fa-handloom"]},
  {id:"hw", label:"Hardware store", items:["hw-workshop","hw-prosupply","hw-toolbox"]},
  {id:"lw", label:"Law firm / Advocate", items:["lw-chambers","lw-counsel","lw-noir"]},
  {id:"nw", label:"News / Newspaper", items:["nw-broadsheet","nw-daily","nw-local"]},
  {id:"tm", label:"Temple / Mandir", items:["tm-mandir"]},
  {id:"gs", label:"Gaushala", items:["gs-gauseva"]},
  {id:"more", label:"Other businesses", items:["business","shop","portfolio","restaurant","clinic","school"]}
];
export { templates, catalog }
