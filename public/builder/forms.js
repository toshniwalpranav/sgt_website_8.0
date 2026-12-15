// Editor sections, row types and notes for each business type.
// Shared by the editor (editor-app.js), the feature list and the PDF guides (guide.js).
// Editor sections for each business type. Each page lists its boxes in order: key -> label.
// "items" is a list of rows with their own photo (products, categories, stories): see ITEM_SPEC.
const FORMS = {
  ca: {
    home: {logo:"Firm logo", name:"Firm name", tagline:"Tagline (e.g. Chartered Accountants)", title:"Main heading", intro:"Introduction", heroImg:"Office or team photo (optional)", ticker:"Due dates on the home page", stats:"Highlights (e.g. 20+ : Years in practice)", ctaText:"Main button text (e.g. Book a consultation)", bandTitle:"Closing message"},
    about: {aboutTitle:"Heading", about:"About the firm (partners, qualifications, clients)", aboutImg:"Partner or office photo (optional)", why:"Why clients choose you"},
    services: {servicesTitle:"Heading", servicesIntro:"Short line under the heading", list:"Services", faq:"Common questions (Question? Answer)"},
    gallery: {galleryTitle:"Heading", photos:"Office photos"},
    contact: {contactTitle:"Heading", contact:"Phone, email and address", hours:"Office hours", footerNote:"Footer note (firm registration no. and ICAI disclaimer)"}
  },
  fa: {
    home: {logo:"Brand logo", name:"Brand name", tagline:"Tagline (e.g. Handmade in Jaipur)", announce:"Offer bar at the very top (e.g. Free shipping above ₹1,999)", title:"Main heading (e.g. The summer edit is here)", intro:"Introduction", heroImg:"Campaign photo (big, at the top)", ctaText:"Main button text (e.g. Shop now)", ticker:"Scrolling strip (offers, one per line)", stats:"Highlights (e.g. 7 days : Easy exchange)", bandTitle:"Closing message"},
    about: {aboutTitle:"Heading", about:"Brand story", aboutImg:"Founder or studio photo (optional)", why:"Why shop with us"},
    services: {servicesTitle:"Heading", servicesIntro:"Short line under the heading", items:"Products", whatsapp:"WhatsApp number for orders (adds an 'Order on WhatsApp' button under each product)", faq:"Questions about size, shipping and exchange (Question? Answer)"},
    gallery: {galleryTitle:"Heading", photos:"Lookbook photos"},
    contact: {contactTitle:"Heading", contact:"Phone, email, Instagram and store address", hours:"Store hours", footerNote:"Footer note (e.g. GST no., return policy line)"}
  },
  hw: {
    home: {logo:"Store logo", name:"Store name", tagline:"Tagline (e.g. Since 1985)", title:"Main heading", intro:"Introduction", heroImg:"Store photo (optional)", ticker:"Scrolling strip (categories or offers)", stats:"Highlights (e.g. 5,000+ : Items in stock)", ctaText:"Main button text", bandTitle:"Closing message"},
    about: {aboutTitle:"Heading", about:"About the store", aboutImg:"Store or owner photo (optional)", why:"Why buy from us"},
    services: {servicesTitle:"Heading", servicesIntro:"Short line under the heading", items:"Product categories", faq:"Common questions (Question? Answer)"},
    gallery: {galleryTitle:"Heading", photos:"Store photos"},
    contact: {contactTitle:"Heading", contact:"Phone, email and address", hours:"Store hours", footerNote:"Footer note (e.g. GST no.)"}
  },
  lw: {
    home: {logo:"Firm logo", name:"Firm or advocate name", tagline:"Tagline (e.g. Advocates & Legal Consultants)", title:"Main heading", intro:"Introduction", heroImg:"Big photo at the top (optional)", ticker:"Courts and forums (scrolling strip)", stats:"Highlights (e.g. 25+ : Years at the Bar)", ctaText:"Main button text (e.g. Book a consultation)", bandTitle:"Closing message"},
    about: {aboutTitle:"Heading", about:"About the chambers (founding, enrolment, courts)", aboutImg:"Founder or office photo (optional)", why:"How you work with clients"},
    services: {servicesTitle:"Heading", servicesIntro:"Short line under the heading", list:"Practice areas", faq:"Common questions (Question? Answer)"},
    gallery: {galleryTitle:"Heading", photos:"Advocates (photo, name and role)"},
    contact: {contactTitle:"Heading", contact:"Phone, email and office address", hours:"Office hours", footerNote:"Footer note (enrolment no. and disclaimer)", disclaimerTitle:"Disclaimer pop-up heading", disclaimer:"Disclaimer pop-up text (shown when the website opens)"}
  },
  nw: {
    home: {logo:"Logo (shown before the paper's name)", name:"Newspaper name", tagline:"Tagline (e.g. Independent news, every morning)", edition:"Edition line (e.g. City edition)", leadSection:"Top story: section", title:"Top story: headline", intro:"Top story: first lines", heroImg:"Top story: photo", ticker:"Breaking news strip (one per line)", tickerLabel:"Strip label (e.g. Breaking)", items:"Stories", ctaText:"Main button text", bandTitle:"Closing message"},
    about: {aboutTitle:"Heading", about:"About the paper", aboutImg:"Newsroom or editor photo (optional)", why:"Our standards"},
    services: {servicesTitle:"Heading", servicesIntro:"Short line under the heading", faq:"Common questions (Question? Answer)"},
    gallery: {galleryTitle:"Heading", photos:"Photo stories"},
    contact: {contactTitle:"Heading", contact:"Newsroom phone, email and address", hours:"Office hours", footerNote:"Footer note (e.g. RNI number, copyright)"}
  },
  more: {
    home: {logo:"Company logo", name:"Website name", title:"Main heading", intro:"Introduction", ctaText:"Main button text", stats:"Highlights"},
    about: {aboutTitle:"Heading", about:"About text", why:"Why choose us"},
    services: {servicesTitle:"Heading", list:"Our services", faq:"Common questions (Question? Answer)"},
    gallery: {galleryTitle:"Heading", photos:"Work and photos"},
    contact: {contactTitle:"Heading", contact:"Phone, email and address", hours:"Working hours"}
  }
};
// Rows that carry their own photo. cols: [key, hint, kind]; kind "img" = photo upload, ["select", options] = dropdown.
const ITEM_SPEC = {
  fa: {add:"+ Add product", blank:{name:"New product", price:"₹", old:"", tag:"New", note:"", img:""},
       cols:[["img","Product photo","img"],["name","Product name"],["price","Price, e.g. ₹1,299"],["old","Old price, to show a sale (optional)"],["tag","Label",["select",["","New","Sale","Bestseller","Few left","Sold out"]]],["note","Short detail, e.g. Linen, S to XL (optional)"]]},
  hw: {add:"+ Add category", blank:{name:"", detail:"", img:""},
       cols:[["img","Photo (optional)","img"],["name","Category, e.g. Power tools"],["detail","What you stock"]]},
  nw: {add:"+ Add story", blank:{sec:"", h:"", r:"", img:""},
       cols:[["img","Story photo (optional)","img"],["sec","Section, e.g. Sports"],["h","Headline"],["r","Short summary"]]}
};
// Which kinds of 6th page each business type offers (law firms: no client reviews, Bar Council rules).
const EXTRA_KINDS = {ca:["steps","pricing","team"], fa:["steps","reviews","team","pricing"], hw:["pricing","brands","steps","reviews"], lw:["steps","pricing","team"], nw:["pricing","steps","team"]};
const PAGE_DEFAULT = {home:"Home", about:"About", services:"Services", gallery:"Gallery", contact:"Contact"};

const kindLabel = {steps:"How it works (steps)", pricing:"Prices / packages", team:"Our team", reviews:"Customer reviews", brands:"Brands / clients"};
// Short notes on what is special about each business type (used by the feature list and the PDF guides).
const FAMILY_NOTES = {
  ca:["Due dates card on the home page (name and date)","Sample text follows ICAI guidelines: no words like best or leading"],
  fa:["Each product: photo, name, price, old price for a sale, label (New, Sale, Bestseller, Few left, Sold out) and a short detail","Order on WhatsApp button under every product, once the WhatsApp number is filled in","Lookbook: big photo grid with captions"],
  hw:["Each product category can have its own photo","6th page can list brands you stock or rental prices"],
  lw:["Advocates: photo, name and role","Disclaimer pop-up with I agree when the website opens (Bar Council of India)","No client reviews: Bar Council rules do not allow them"],
  nw:["Each story: section, headline, summary and its own photo","The section menu is made from your stories","Breaking news strip with its own label"],
  more:["Position (left, middle, right) for every heading"]
};
const FAMILY_LABEL = {ca:"CA & tax firm", fa:"Clothing brand", hw:"Hardware store", lw:"Law firm / Advocate", nw:"News / Newspaper", more:"Other businesses"};

export { FORMS, ITEM_SPEC, EXTRA_KINDS, PAGE_DEFAULT, kindLabel, FAMILY_NOTES, FAMILY_LABEL }
