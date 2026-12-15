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

// Business types shown in the editor. The six original templates stay under "Other businesses".
const catalog = [
  {id:"ca", label:"CA & tax firm", items:["ca-ledger","ca-clarity","ca-advisory"]},
  {id:"fa", label:"Clothing brand", items:["fa-atelier","fa-street","fa-handloom"]},
  {id:"hw", label:"Hardware store", items:["hw-workshop","hw-prosupply","hw-toolbox"]},
  {id:"lw", label:"Law firm / Advocate", items:["lw-chambers","lw-counsel","lw-noir"]},
  {id:"nw", label:"News / Newspaper", items:["nw-broadsheet","nw-daily","nw-local"]},
  {id:"more", label:"Other businesses", items:["business","shop","portfolio","restaurant","clinic","school"]}
];
export { templates, catalog }
