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
     /<slug>            → guestbook/<page>.html (or <file>.html)
     /<slug>/data.json  → guestbook/<file>.json (the page's content)
     /<slug>/pdf/<name>.pdf → guestbook/<file>-pdf/<name>.pdf (menus, lists)
   Never link to it from another page, and keep it out of robots.txt and
   sitemap.xml (scripts/build-es.mjs only builds root and villas/ pages). */
const GUESTBOOKS = [
  // page: the HTML file the slug opens (the v2 layout); file: its data and PDFs.
  { env: "GUESTBOOK_AQUA_SLUG", file: "villa-aqua", page: "villa-aqua-v2" },
];
const GUESTBOOK_DIR = /^\/guestbook(\/|$)/i;
const SLUG_FORMAT = /^[A-Za-z0-9_-]{32,128}$/;
const PDF_PATH = /^\/pdf\/([a-z0-9-]{1,64}\.pdf)$/;
const GUESTBOOK_HEADERS = {
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "Cache-Control": "private, no-store",
};

/* Where the request lands in a Guest Book: "page", "data", or null. */
function guestbookRoute(path) {
  for (const g of GUESTBOOKS) {
    const slug = (typeof process !== "undefined" && process.env && process.env[g.env]) || "";
    if (!SLUG_FORMAT.test(slug)) continue;
    if (path === `/${slug}` || path === `/${slug}/`) return { g, kind: "page" };
    if (path === `/${slug}/data.json`) return { g, kind: "data" };
    const pdf = path.slice(slug.length + 1).match(PDF_PATH);
    if (path.startsWith(`/${slug}/`) && pdf) return { g, kind: "pdf", name: pdf[1] };
  }
  return null;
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
    url.pathname = gb.kind === "pdf"
      ? `/guestbook/${gb.g.file}-pdf/${gb.name}`
      : gb.kind === "page" ? `/guestbook/${gb.g.page || gb.g.file}.html` : `/guestbook/${gb.g.file}.json`;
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
