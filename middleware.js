import aquaSampleMenu from "./guestbook/villa-aqua-sample-menu.json" with { type: "json" };
import aquaShopping from "./guestbook/villa-aqua-shopping.json" with { type: "json" };
import aquaSpaMenu from "./guestbook/villa-aqua-spa-menu.json" with { type: "json" };
import aquaFoodBeverage from "./guestbook/villa-aqua-food-beverage.json" with { type: "json" };
import aquaEpicExperiences from "./guestbook/villa-aqua-epic-experiences.json" with { type: "json" };
import aquaGuestbook from "./guestbook/villa-aqua.json" with { type: "json" };
import kefiGuestbook from "./guestbook/kasa-kefi.json" with { type: "json" };

/* Villa domains (casacorazonpdc.com, kasakefi.mx, villaaqua.com) are the home
   of their villa page:
   - on the villa domain, "/" (and "/es/") serve the villa page while the
     address bar keeps the villa's domain; any other page of the site
     (Home, Our Villas, FAQ…) goes back to the main site;
   - on the main site, the villa page sends the visitor to the villa domain.
   Runs before static files, so "/" gets the villa page instead of index.html.
   Assets, /api and other files are never touched.
   Same domain list as VILLA_DOMAINS in scripts/build-es.mjs (canonical URLs). */

/* `live`: the domain already points at this Vercel project. Only live domains
   receive visitors from the main site. */
const VILLAS = [
  { page: "casa-corazon", host: "www.casacorazonpdc.com", match: /^(www\.)?casacorazonpdc\.com$/, live: true },
  { page: "kasa-kefi", host: "www.kasakefi.mx", match: /^(www\.)?kasakefi\.mx$/, live: true },
  { page: "villa-aqua", host: "www.villaaqua.com", match: /^(www\.)?villaaqua\.com(\.mx)?$/, spanishMatch: /^(www\.)?villaaqua\.com\.mx$/, live: true },
];

/* Main site. */
const MAIN_HOST = "www.mexicoluxestays.com";
const MAIN_HOSTS = [MAIN_HOST, "mexicoluxestays.com"];

/* Hostaway Booking Engine (MLS_BOOKING_ENGINE_URL in assets/js/villas-data.js)
   and the paths its widgets link to: /checkout/{id}, /listings…, with or
   without a language (/en/, /es/). The site has no pages there. */
const BOOKING_ENGINE = "https://reservas.mexicoluxestays.com";
const BOOKING_ENGINE_PATH = /^\/(?:[a-z]{2}\/)?(?:checkout|listings)(?:\/|$)/;

export const config = { matcher: ["/((?!api/|assets/|es/assets/).*)"] };

/* Guest Books: one hidden page per villa, for guests who are staying there.
   Hidden, not protected: the page lives at /<slug>, and the slug is never in
   the repo. It comes from a Vercel environment variable (`env` below). With
   the variable unset, or set to something short or with odd characters, the
   page doesn't exist (404). Its files live in /guestbook/ and that folder
   always gives 404 when asked for directly:
     /<slug>            → the matching villa Guest Book
     /<slug>/data.json  → bilingual content with optional Vercel configuration
     /<slug>/<menu>.pdf → guestbook/<file>-<menu>.pdf, a copy of a menu page
     /<slug>/pdf/<name>.pdf → guestbook/<file>-pdf/<name>.pdf
   Keep it unlinked and out of robots.txt and sitemap.xml. */
const GUESTBOOK_DIR = /^\/guestbook(\/|$)/i;
const SLUG_FORMAT = /^[A-Za-z0-9_-]{32,128}$/;
const LOCAL_PDF = /^[a-z0-9-]{1,64}\.pdf$/;
const GUESTBOOK_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "private, no-store",
};

/* Menus rebuilt as pages, each with a PDF copy to download or share. */
const AQUA_DOCUMENTS = [aquaSpaMenu, aquaFoodBeverage, aquaEpicExperiences];

function guestbookRoute(path) {
  const guestbooks = [
    { slug: process.env.GUESTBOOK_AQUA_SLUG, file: "villa-aqua", loadData: aquaGuestbookData, documents: AQUA_DOCUMENTS },
    { slug: process.env.GUESTBOOK_KEFI_SLUG, file: "kasa-kefi", loadData: kefiGuestbookData },
  ];
  for (const book of guestbooks) {
    if (!SLUG_FORMAT.test(book.slug || "")) continue;
    if (path === `/${book.slug}` || path === `/${book.slug}/`) return { book, kind: "page" };
    if (path === `/${book.slug}/data.json`) return { book, kind: "data" };
    const document = book.documents?.find(({ id }) => path === `/${book.slug}/${id}.pdf`);
    if (document) return { book, kind: "document", document };
    const pdf = path.startsWith(`/${book.slug}/pdf/`) && path.slice(`/${book.slug}/pdf/`.length);
    if (pdf && LOCAL_PDF.test(pdf)) return { book, kind: "pdf", name: pdf };
  }
  return null;
}

function readGuestbookConfig(raw) {
  try {
    return JSON.parse(raw || "{}") ?? {};
  } catch {
    return {};
  }
}

function externalPdfUrl(value) {
  if (typeof value !== "string") return "";
  if (LOCAL_PDF.test(value.trim())) return value.trim(); // kept in guestbook/<villa>-pdf/
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
  } catch {
    return "";
  }
}

function guestbookMenus(menus, config) {
  const pdfs = readGuestbookConfig(config);
  return menus.map((menu) => {
    if (menu.section) return menu;
    const url = pdfs[menu.id] ?? menu.url;
    return {
      ...menu,
      url: typeof url === "string" ? externalPdfUrl(url) : {
        es: externalPdfUrl(url?.es),
        en: externalPdfUrl(url?.en),
      },
    };
  });
}

/* {"network":"…","password":"…"}; without both, the guide shows no WiFi card. */
function guestbookWifi(raw) {
  const { network, password } = readGuestbookConfig(raw);
  return typeof network === "string" && typeof password === "string" ? { network, password } : {};
}

function kefiGuestbookData() {
  return {
    ...kefiGuestbook,
    wifi: guestbookWifi(process.env.GUESTBOOK_KEFI_WIFI),
    menus: guestbookMenus(kefiGuestbook.menus, process.env.GUESTBOOK_KEFI_PDF_URLS),
  };
}

function aquaGuestbookData() {
  const staff = readGuestbookConfig(process.env.GUESTBOOK_AQUA_STAFF_CONTACTS);
  const menus = guestbookMenus(aquaGuestbook.menus, process.env.GUESTBOOK_AQUA_PDF_URLS);
  const sections = aquaGuestbook.sections.map((section) => {
    if (section.id !== "contact") return section;

    const blocks = section.blocks.map((block) => {
      if (block.source !== "staffContacts") return block;

      const rows = block.rows.flatMap(({ contact, label }) => {
        const { name, phone } = staff[contact] || {};
        if (typeof name !== "string" || !name.trim() ||
            typeof phone !== "string" || !/^\+?[0-9 ().-]+$/.test(phone.trim()) ||
            !/^\d{7,15}$/.test(phone.replace(/\D/g, ""))) return [];

        const value = `${name.trim()} · ${phone.trim()}`;
        return [{ label, value: { es: value, en: value }, url: `https://wa.me/${phone.replace(/\D/g, "")}` }];
      });
      return { type: "facts", stack: true, rows };
    });

    return { ...section, blocks };
  });

  // The "Concierge" button at the bottom calls the on-site concierge once configured.
  const conciergeDigits = String(staff.concierge?.phone || "").replace(/\D/g, "");
  const contacts = /^\d{7,15}$/.test(conciergeDigits)
    ? { ...aquaGuestbook.contacts, concierge: `+${conciergeDigits}` } : aquaGuestbook.contacts;

  const { section: id, title } = menus.find((menu) => menu.id === "shopping-list");
  const shoppingSection = { id, title, parent: "menus", blocks: [{ type: "shopping" }] };

  return { ...aquaGuestbook, wifi: guestbookWifi(process.env.GUESTBOOK_AQUA_WIFI), contacts, menus,
    shopping: aquaShopping, sections: [...sections, aquaSampleMenu, shoppingSection, ...AQUA_DOCUMENTS] };
}

/* No such page: a path with no file behind it, so the site's own 404 page
   answers with status 404. */
const notFound = (url) => {
  url.pathname = "/404-not-found";
  url.search = "";
  return new Response(null, { headers: { "x-middleware-rewrite": url.toString() } });
};

const isPage = (path) => path.endsWith("/") || path.endsWith(".html") || !path.split("/").pop().includes(".");

const redirect = (url) => new Response(null, { status: 308, headers: { Location: url } });

export default function middleware(request) {
  const url = new URL(request.url);
  const path = url.pathname;

  /* Guest Books first: their data file isn't a "page", and the villa-domain
     rules below would send /<slug> elsewhere. */
  if (GUESTBOOK_DIR.test(path)) return notFound(url);
  const gb = guestbookRoute(path);
  if (gb) {
    // A villa domain (www.villaaqua.com/<slug>, e.g. from a QR) → the main site.
    if (VILLAS.some((v) => v.match.test(url.hostname))) {
      return new Response(null, { status: 307, headers: { Location: `https://${MAIN_HOST}${path}${url.search}`, ...GUESTBOOK_HEADERS } });
    }
    if (gb.kind === "data") {
      return Response.json(gb.book.loadData(), { headers: GUESTBOOK_HEADERS });
    }
    if (gb.kind === "document") {
      url.pathname = `/guestbook/${gb.book.file}-${gb.document.id}.pdf`;
      return new Response(null, { headers: { "x-middleware-rewrite": url.toString(), ...GUESTBOOK_HEADERS,
        "Content-Disposition": `attachment; filename="${gb.document.pdfName}"` } });
    }
    url.pathname = gb.kind === "pdf" ? `/guestbook/${gb.book.file}-pdf/${gb.name}` : "/guestbook/guide-v2.html";
    return new Response(null, { headers: { "x-middleware-rewrite": url.toString(), ...GUESTBOOK_HEADERS } });
  }

  if (!isPage(path)) return;

  /* Booking Engine links built on a villa domain from before it pointed here
     (e.g. kasakava.com's Hostaway widget: www.kasakefi.mx/checkout/305921)
     go on to the Booking Engine with their dates and guests. */
  if (BOOKING_ENGINE_PATH.test(path)) return redirect(`${BOOKING_ENGINE}${path}${url.search}`);

  const es = /^\/es(\/|$)/.test(path);
  const enPath = es ? path.slice(3) || "/" : path;
  const villaAt = (v) => enPath === `/villas/${v.page}.html` || enPath === `/villas/${v.page}`;

  const villa = VILLAS.find((v) => v.match.test(url.hostname));
  if (villa) {
    // Other spellings of the villa's domain → its one address. Hosts in
    // `spanishMatch` (villaaqua.com.mx) are the Spanish domain: they go to the
    // /es/ version of the same path.
    if (url.hostname !== villa.host) {
      const toSpanish = villa.spanishMatch && villa.spanishMatch.test(url.hostname) && !es;
      return redirect(`https://${villa.host}${toSpanish ? "/es" + path : path}${url.search}`);
    }
    if (enPath === "/") {
      url.pathname = (es ? "/es/villas/" : "/villas/") + villa.page + ".html";
      return new Response(null, { headers: { "x-middleware-rewrite": url.toString() } });
    }
    if (villaAt(villa)) return redirect(`https://${url.host}${es ? "/es/" : "/"}${url.search}`);
    return redirect(`https://${MAIN_HOST}${path}${url.search}`);
  }

  if (MAIN_HOSTS.includes(url.hostname)) {
    const target = VILLAS.find((v) => v.live && villaAt(v));
    if (target) return redirect(`https://${target.host}${es ? "/es/" : "/"}${url.search}`);
  }
}
