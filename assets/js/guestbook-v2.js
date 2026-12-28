/* Shared Guest Book v2 renderer for guestbook/guide-v2.html.
   Same data as guestbook.js (<page URL>/data.json), different layout:
   - Home: short photo, "Lo esencial" card, big tile per section.
   - Each section opens as its own screen (#<section id>) with a big
     "Volver" button; the browser's back button works too.
   - Call + WhatsApp always visible at the bottom.
   Same text rules as v1: a text missing in the current language hides. */
(function () {
  "use strict";

  const LANGS = ["es", "en"];
  let data = null;
  let menuCategory = -1;
  let lang = pickLang();
  let booking = null;
  let bookingCode = "";
  let bookingId = "";
  let bookingStatus = "";
  let pendingBooking = null;

  function pickLang() {
    const q = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(q)) return q;
    try {
      const saved = localStorage.getItem("mlsLang");
      if (LANGS.includes(saved)) return saved;
    } catch (e) { /* storage blocked */ }
    return /^es\b/i.test(navigator.language || "") ? "es" : "en";
  }

  /* Labels only this layout needs. */
  const UI = {
    guide: { es: "Guía para huéspedes", en: "Guest guide" },
    essentials: { es: "Lo esencial", en: "The essentials" },
    wifi: { es: "WiFi", en: "WiFi" },
    copy: { es: "Copiar", en: "Copy" },
    copied: { es: "Copiado", en: "Copied" },
    topics: { es: "¿Qué necesitas?", en: "What do you need?" },
    back: { es: "Volver al inicio", en: "Back to start" },
    backToMenus: { es: "Volver a menús", en: "Back to menus" },
    menuFilter: { es: "Filtrar por categoría", en: "Filter by category" },
    fullMenu: { es: "Todo el menú", en: "Full menu" },
    call: { es: "Concierge", en: "Concierge" },
    contact: { es: "Contacto", en: "Contact" },
    emergency: { es: "Emergencias", en: "Emergency" },
    acceptRules: { es: "He leído y acepto", en: "I have read and accept" },
    localRules: { es: "Se guarda en este dispositivo.", en: "Saved on this device." },
    sessionRules: { es: "Se conserva durante esta visita.", en: "Saved for this visit." },
    help: { es: "¿Dudas? Llámanos o escríbenos, a cualquier hora.", en: "Questions? Call or message us, any time." },
    search: { es: "Buscar", en: "Search" },
    searchPlaceholder: { es: "¿Qué buscas?", en: "What are you looking for?" },
    searchHint: { es: "Escribe una palabra, por ejemplo: alberca, chef, salida, toallas.", en: "Type a word, for example: pool, chef, check-out, towels." },
    searchNone: { es: "No encontramos nada con esa palabra. Pregúntanos por WhatsApp:", en: "Nothing found for that word. Ask us on WhatsApp:" },
    close: { es: "Cerrar", en: "Close" },
    booking: { es: "Tu reserva", en: "Your booking" },
    bookingCode: { es: "Código de reserva", en: "Booking code" },
    openBooking: { es: "Ver reserva", en: "View booking" },
    closeBooking: { es: "Cerrar reserva", en: "Close booking" },
    invalidBooking: { es: "El código no abre una reserva de esta villa.", en: "This code does not open a booking for this villa." },
    mainGuest: { es: "Huésped principal", en: "Lead guest" },
    checkInDate: { es: "Fecha de llegada", en: "Arrival date" },
    checkOutDate: { es: "Fecha de salida", en: "Departure date" },
    rooms: { es: "Habitaciones", en: "Rooms" },
    guestCount: { es: "Total de huéspedes", en: "Total guests" },
    adults: { es: "Adultos", en: "Adults" },
    children: { es: "Niños", en: "Children" },
    allergies: { es: "Alergias", en: "Allergies" },
    sendWhatsapp: { es: "Enviar por WhatsApp", en: "Send on WhatsApp" },
    ownVehicle: { es: "Llegada en vehículo propio", en: "Arrival in your own vehicle" },
    origin: { es: "Procedencia", en: "Coming from" },
    arrivalTime: { es: "Hora estimada de llegada", en: "Estimated arrival time" },
    vehicleMake: { es: "Marca", en: "Make" },
    vehicleColor: { es: "Color", en: "Color" },
    plate: { es: "Matrícula", en: "License plate" },
    passengers: { es: "Pasajeros", en: "Passengers" },
    celebrations: { es: "Celebraciones especiales", en: "Special celebrations" },
    occasion: { es: "Motivo de la celebración", en: "Occasion" },
    occasionDate: { es: "Fecha de la celebración", en: "Celebration date" },
    details: { es: "Detalles o peticiones", en: "Details or requests" },
    ratesNote: { es: "Las tarifas están sujetas a cambios sin previo aviso y no incluyen el IVA del {vat}.", en: "Rates are subject to change without prior notice and do not include {vat} VAT." },
    airportArrival: { es: "Datos de tu vuelo", en: "Your flight details" },
    airline: { es: "Aerolínea", en: "Airline" },
    flightNumber: { es: "Número de vuelo", en: "Flight number" },
    flightDate: { es: "Fecha de llegada", en: "Arrival date" },
    flightTime: { es: "Hora de llegada", en: "Arrival time" },
    terminal: { es: "Terminal", en: "Terminal" },
    signName: { es: "Nombre para el letrero del chofer", en: "Name for the driver's sign" },
    wristbands: { es: "Nombres para los brazaletes", en: "Names for the wristbands" },
    guestNames: { es: "Nombre completo de cada huésped (uno por línea)", en: "Full name of each guest (one per line)" },
    vehicleAccess: { es: "Acceso QR para tu vehículo", en: "QR access for your vehicle" },
    driverName: { es: "Nombre del conductor", en: "Driver's name" },
    vehicleModel: { es: "Modelo", en: "Model" },
    vehiclePeople: { es: "Personas que irán en el vehículo", en: "People traveling in the vehicle" },
    accessFrom: { es: "Acceso desde", en: "Access from" },
    accessTo: { es: "Acceso hasta", en: "Access until" },
    preStock: { es: "Pedido de pre-stock", en: "Pre-stocking order" },
    pantryHelp: { es: "Abre cada categoría y escribe un producto por línea, con cantidad y marca si tienes preferencia.", en: "Open each category and write one item per line, with the quantity and the brand if you have a preference." },
    lineCount: { es: "Productos pedidos", en: "Items ordered" },
    guestAllergies: { es: "Alergias por huésped", en: "Allergies by guest" },
    guestName: { es: "Nombre del huésped", en: "Guest name" },
    allergyDetails: { es: "Alergias o restricciones alimentarias", en: "Allergies or dietary restrictions" },
    roomPolicy: { es: "{count} huéspedes por habitación.", en: "{count} guests per room." },
  };
  /* Short names for the tiles; the section screen uses the full title. */
  const SHORT = {
    welcome: { es: "Bienvenida", en: "Welcome" },
    arrival: { es: "Llegada", en: "Arrival" },
    house: { es: "La casa", en: "The house" },
    included: { es: "Chef e incluidos", en: "Chef & included" },
    extras: { es: "Extras", en: "Extras" },
    menus: { es: "Menús", en: "Menus" },
    around: { es: "Alrededores", en: "Around" },
    "day-by-day": { es: "Día a día", en: "Day by day" },
    departure: { es: "Salida", en: "Departure" },
    contact: { es: "Contacto", en: "Contact" },
  };
  const ICONS = {
    welcome: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
    arrival: '<path d="M5 11l2-5h10l2 5"/><rect x="3" y="11" width="18" height="6" rx="2"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/>',
    house: '<path d="M3 20h18"/><path d="M5 20V9h14v11"/><path d="M3 9l9-5 9 5"/><path d="M9 20v-5h6v5"/>',
    included: '<path d="M7 3v7a2 2 0 0 0 2 2v9"/><path d="M11 3v7a2 2 0 0 1-2 2"/><path d="M17 21V3c-2 1-3 3.5-3 7h3"/>',
    extras: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
    menus: '<path d="M6 3h9l3 3v15H6z"/><path d="M9 10h6M9 14h6M9 18h4"/>',
    around: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    "day-by-day": '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    departure: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/><path d="M3 13h18"/>',
    contact: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
    wifi: '<path d="M2 9a15 15 0 0 1 20 0"/><path d="M5 12.5a10 10 0 0 1 14 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><path d="M12 19.5h.01"/>',
    clockIn: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    arrow: '<path d="M9 5l7 7-7 7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
  };
  const WA_PATH = '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/>';

  /* ---------- helpers ---------- */
  const t = (obj) => (obj && typeof obj[lang] === "string" ? obj[lang].trim() : "");
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const icon = (name, cls) => {
    const s = el("span", cls || "g2-icon");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name] || ICONS.welcome}</svg>`;
    return s;
  };
  const rich = (tag, cls, text) => {
    const n = el(tag, cls);
    const esc = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    n.innerHTML = esc.replace(/&lt;b&gt;/g, "<b>").replace(/&lt;\/b&gt;/g, "</b>");
    return n;
  };
  const safeUrl = (u) => (typeof u === "string" && /^https:\/\/[^\s"<>]+$/.test(u.trim()) ? u.trim() : "");
  // A PDF kept with the page ("aqua-spa.pdf" → /<slug>/pdf/aqua-spa.pdf), or any https link.
  const menuUrl = (u) => (typeof u === "string" && /^[a-z0-9-]{1,64}\.pdf$/.test(u.trim())
    ? location.pathname.replace(/\/+$/, "") + "/pdf/" + u.trim() : safeUrl(u));
  const waHref = (message) => `https://wa.me/${encodeURIComponent(data.whatsapp)}?text=${encodeURIComponent(message)}`;
  const waTopicHref = (topic) => waHref(`${t(data.whatsappGreeting)} ${topic}.`);

  function requestHref(title, lines = []) {
    const reference = nonempty(booking?.reference);
    const bookingLine = reference ? `${t(UI.booking)}: ${reference}` : "";
    return waHref([`${data.villa} · ${title}`, bookingLine, ...lines].filter(Boolean).join("\n"));
  }

  const FORM_FIELDS = {
    ownVehicle: [
      ["origin", "text"], ["arrivalTime", "time"], ["vehicleMake", "text"],
      ["vehicleColor", "text"], ["plate", "text"], ["passengers", "number"],
    ],
    airportArrival: [
      ["airline", "text"], ["flightNumber", "text"], ["flightDate", "date"], ["flightTime", "time"],
      ["terminal", "text", false], ["passengers", "number"], ["signName", "text"],
    ],
    wristbands: [["guestNames", "textarea"]],
    vehicleAccess: [
      ["driverName", "text"], ["vehicleMake", "text"], ["vehicleModel", "text"], ["vehicleColor", "text"],
      ["plate", "text"], ["vehiclePeople", "number"], ["accessFrom", "date"], ["accessTo", "date"],
    ],
    guestAllergies: [["guestName", "text"], ["allergyDetails", "textarea"]],
    celebrations: [
      ["occasion", "text"], ["occasionDate", "date"], ["details", "textarea", false],
    ],
  };

  function guestField(key, type, required = true) {
    const label = el("label", "g2-field", t(UI[key]));
    const input = el(type === "textarea" ? "textarea" : "input");
    input.name = key;
    if (type !== "textarea") input.type = type;
    else input.rows = 3;
    if (type === "number") { input.min = "1"; input.step = "1"; }
    input.required = required;
    input.maxLength = type === "textarea" ? 600 : 120;
    input.autocomplete = "off";
    label.append(input);
    return label;
  }

  function sendButton() {
    const button = el("button", "g2-btn g2-btn--wa", t(UI.sendWhatsapp));
    button.type = "submit";
    return button;
  }

  function sendRequest(title, lines) {
    window.open(requestHref(title, lines), "_blank", "noopener,noreferrer");
  }

  function guestForm(kind) {
    const fields = FORM_FIELDS[kind];
    if (!fields || !data.whatsapp) return null;
    const form = el("form", "g2-form");
    form.append(...fields.map((field) => guestField(...field)), sendButton());
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const values = new FormData(form);
      const lines = fields.map(([key, type]) => {
        const value = values.get(key).trim();
        if (!value) return "";
        return `${t(UI[key])}: ${type === "date" ? bookingDate(value) : value}`;
      }).filter(Boolean);
      sendRequest(t(UI[kind]), lines);
    });
    return form;
  }

  /* Categories of the owner's pre-stock grocery list (PDF). */
  const PANTRY = [
    [{ es: "Frutas y verduras", en: "Fruits & vegetables" }, { es: "Manzanas, limones, papaya, lechuga…", en: "Apples, limes, papaya, lettuce…" }],
    [{ es: "Lácteos y helados", en: "Dairy & ice cream" }, { es: "Leche, queso, mantequilla, yogur…", en: "Milk, cheese, butter, yogurt…" }],
    [{ es: "Carnes, pescados y mariscos", en: "Meat & seafood" }, { es: "Arrachera, pollo, jamón, camarón…", en: "Arrachera, chicken, ham, shrimp…" }],
    [{ es: "Bebidas, café y té", en: "Beverages, mixers, coffee & tea" }, { es: "Agua, jugo, refrescos, café…", en: "Water, juice, sodas, coffee…" }],
    [{ es: "Bebidas alcohólicas", en: "Alcoholic beverages" }, { es: "Cerveza, vino, tequila…", en: "Beer, wine, tequila…" }],
    [{ es: "Panes y cereales", en: "Breads & cereals" }, { es: "Pan blanco, bagels, cereal…", en: "White bread, bagels, cereal…" }],
    [{ es: "Pasta y legumbres", en: "Pasta & legumes" }, { es: "Espagueti, arroz, frijoles…", en: "Spaghetti, rice, beans…" }],
    [{ es: "Condimentos, salsas y mermeladas", en: "Condiments, salsas & jams" }, { es: "Kétchup, mayonesa, salsa verde, miel…", en: "Ketchup, mayonnaise, salsa verde, honey…" }],
    [{ es: "Snacks", en: "Snacks" }, { es: "Papas, nueces, totopos, galletas…", en: "Chips, nuts, tortilla chips, cookies…" }],
    [{ es: "Papel y limpieza", en: "Paper goods & cleaning" }, null],
  ];

  function preStockForm() {
    if (!data.whatsapp) return null;
    const form = el("form", "g2-form");
    form.append(el("p", "g2-p", t(UI.pantryHelp)));
    const status = el("output", "g2-count");
    status.setAttribute("aria-live", "polite");
    const button = sendButton();
    const groups = PANTRY.map(([title, hint]) => {
      const box = el("details", "g2-pantry");
      const summary = el("summary", "", t(title));
      const badge = el("span", "g2-pantry-count");
      summary.append(badge);
      const input = el("textarea");
      input.rows = 3;
      input.maxLength = 300;
      input.autocomplete = "off";
      input.placeholder = t(hint);
      input.setAttribute("aria-label", t(title));
      box.append(summary, input);
      const lines = () => input.value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      return { box, badge, input, title, lines };
    });
    function update() {
      let total = 0;
      groups.forEach(({ badge, lines }) => {
        const n = lines().length;
        badge.textContent = n || "";
        total += n;
      });
      status.textContent = `${t(UI.lineCount)}: ${total}`;
      button.disabled = !total;
    }
    form.addEventListener("input", update);
    form.append(...groups.map(({ box }) => box), status, button);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const order = groups.flatMap(({ title, lines }) => {
        const items = lines();
        return items.length ? ["", `*${t(title)}*`, ...items.map((item) => `• ${item}`)] : [];
      });
      if (order.length) sendRequest(t(UI.preStock), [status.textContent, order.slice(1).join("\n")]);
    });
    update();
    return form;
  }

  const percent = (rate) => new Intl.NumberFormat(lang === "es" ? "es-MX" : "en-US", { style: "percent" }).format(rate);
  function servicePrice(price) {
    if (!price) return "";
    const qualifier = t(price.qualifier);
    let value = "";
    if (Number.isFinite(price.rate) && price.rate >= 0) value = percent(price.rate);
    if (Number.isFinite(price.amount) && price.amount >= 0 && /^[A-Z]{3}$/.test(price.currency || "")) {
      value = new Intl.NumberFormat(lang === "es" ? "es-MX" : "en-US", {
        style: "currency", currency: price.currency, currencyDisplay: "code",
        minimumFractionDigits: Number.isInteger(price.amount) ? 0 : 2,
      }).format(price.amount);
    }
    return value ? [qualifier, value].filter(Boolean).join(" · ") : "";
  }

  function waButton(label, href, small) {
    const a = el("a", small ? "g2-btn g2-btn--wa g2-btn--small" : "g2-btn g2-btn--wa");
    a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.innerHTML = `<svg viewBox="0 0 24 24" class="fill" aria-hidden="true">${WA_PATH}</svg>`;
    a.append(el("span", "", label));
    return a;
  }

  /* The fragment keeps the guest's key out of HTTP requests. Each route
     carries it so language switching, refresh and browser history still work. */
  function routeHash(section = "", code = bookingCode) {
    return `#${section}${code ? `?${new URLSearchParams({ res: code })}` : ""}`;
  }

  function readRoute() {
    const [section, query] = location.hash.slice(1).split("?", 2);
    return { section, code: new URLSearchParams(query).get("res") || "" };
  }

  const bytes = (value) => Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const encoded = (value) => btoa(String.fromCharCode(...new Uint8Array(value)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

  async function readBooking(code) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(code)) return null;
    const raw = bytes(code);
    if (encoded(raw) !== code) return null;
    const id = encoded(await crypto.subtle.digest("SHA-256", raw));
    const record = data.bookings?.[id];
    if (!record) return null;
    const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["decrypt"]);
    const plaintext = await crypto.subtle.decrypt({
      name: "AES-GCM",
      iv: bytes(record.iv),
      additionalData: new TextEncoder().encode(data.villaId),
    }, key, bytes(record.ciphertext));
    const result = JSON.parse(new TextDecoder().decode(plaintext));
    return result && typeof result === "object" && !Array.isArray(result) ? { details: result, id } : null;
  }

  function openBooking(code) {
    const { section } = readRoute();
    const hash = routeHash(section, code);
    history.replaceState(null, "", hash === "#" ? location.pathname + location.search : hash);
    onRoute(true);
  }

  const nonempty = (value) => typeof value === "string" ? value.trim() : "";
  const count = (value) => Number.isSafeInteger(value) && value >= 0 ? value : null;

  function bookingDate(value, dateStyle = "long") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return "";
    const date = new Date(`${value}T00:00:00Z`);
    if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) return "";
    return new Intl.DateTimeFormat(lang, { dateStyle, timeZone: "UTC" }).format(date);
  }

  function bookingView() {
    if (!data.reservation) return null;
    const card = el("section", "g2-essentials g2-booking");
    const heading = el("h2", "g2-section-label", t(UI.booking));
    heading.id = "g2-booking-title";
    card.setAttribute("aria-labelledby", heading.id);
    card.append(heading);
    if (booking) {
      const groups = [
        ["guest", [["mainGuest", nonempty(booking.mainGuest)]]],
        ["dates", [
          ["checkInDate", bookingDate(booking.checkIn, "medium")],
          ["checkOutDate", bookingDate(booking.checkOut, "medium")],
        ]],
        ["counts", [
          ["rooms", count(booking.rooms)],
          ["guestCount", count(booking.guestCount)],
          ["adults", count(booking.adults)],
          ["children", count(booking.children)],
        ]],
        ["allergies", [["allergies", nonempty(booking.allergies) || t(booking.allergies)]]],
      ];
      groups.forEach(([group, fields]) => {
        const rows = fields.filter(([, value]) => value !== "" && value !== null);
        if (!rows.length) return;
        const dl = el("dl", `g2-booking-group g2-booking-group--${group}`);
        rows.forEach(([label, value]) => {
          const row = el("div", "g2-fact");
          row.append(el("dt", "", t(UI[label])), el("dd", "", value));
          dl.append(row);
        });
        card.append(dl);
      });
    }
    const perRoom = count(data.reservation.guestsPerRoom);
    const policy = t(data.reservation.roomPolicy) || (perRoom ? t(UI.roomPolicy).replace("{count}", perRoom) : "");
    if (policy) card.append(el("p", "g2-booking-policy", policy));
    if (booking) {
      const button = el("button", "g2-btn g2-btn--ghost", t(UI.closeBooking));
      button.type = "button";
      button.addEventListener("click", () => openBooking(""));
      card.append(button);
    } else {
      const form = el("form", "g2-form");
      const label = el("label", "g2-field", t(UI.bookingCode));
      const input = el("input");
      input.type = "password";
      input.autocomplete = "off";
      input.spellcheck = false;
      input.required = true;
      input.maxLength = 100;
      label.append(input);
      const button = el("button", "g2-btn g2-btn--ghost", t(UI.openBooking));
      button.type = "submit";
      form.append(label, button);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        openBooking(input.value.trim());
      });
      if (bookingStatus) {
        const status = el("p", "g2-p", t(UI.invalidBooking));
        status.setAttribute("role", "alert");
        form.append(status);
      }
      card.append(form);
    }
    return card;
  }

  const phone = (value) => typeof value === "string" && /^\+?\d{3,15}$/.test(value) ? value : "";

  function renderContacts() {
    const dock = document.querySelector(".g2-dock");
    dock.setAttribute("aria-label", t(UI.contact));
    const whatsapp = dock.querySelector("[data-g2-wa]");
    whatsapp.hidden = !data.whatsapp;
    if (data.whatsapp) whatsapp.href = waHref(t(data.whatsappGeneral));
    const concierge = dock.querySelector("[data-g2-call]");
    const conciergePhone = phone(data.contacts?.concierge) || phone(data.whatsapp ? `+${data.whatsapp}` : "");
    concierge.hidden = !conciergePhone;
    if (conciergePhone) concierge.href = `tel:${conciergePhone}`;

    const number = phone(data.contacts?.emergency);
    let emergency = dock.querySelector("[data-g2-emergency]");
    if (number && !emergency) {
      emergency = el("a", "g2-dock-btn g2-dock-btn--emergency");
      emergency.setAttribute("data-g2-emergency", "");
      dock.append(emergency);
    }
    if (emergency) {
      emergency.hidden = !number;
      emergency.href = `tel:${number}`;
      emergency.replaceChildren(el("span", "", t(UI.emergency)), el("strong", "", number));
    }
  }

  const rulesState = new Map();
  function rulesAcceptance() {
    if (!data.rulesVersion) return null;
    const key = `mlsRules:${data.villaId}:${data.rulesVersion}:${bookingId || "guide"}`;
    const wrap = el("div", "g2-rules");
    const label = el("label", "g2-rules-choice");
    const input = el("input");
    input.type = "checkbox";
    const hint = el("p", "g2-p", t(UI.localRules));
    hint.id = "g2-rules-storage";
    input.setAttribute("aria-describedby", hint.id);
    input.checked = rulesState.get(key) || false;
    try { input.checked = localStorage.getItem(key) === "1"; }
    catch { hint.textContent = t(UI.sessionRules); }
    input.addEventListener("change", () => {
      rulesState.set(key, input.checked);
      try {
        if (input.checked) localStorage.setItem(key, "1");
        else localStorage.removeItem(key);
      } catch {
        hint.textContent = t(UI.sessionRules);
      }
    });
    label.append(input, el("span", "", t(UI.acceptRules)));
    wrap.append(label, hint);
    return wrap;
  }

  function bookingTimeline() {
    if (!Array.isArray(booking?.events)) return null;
    const rows = booking.events.flatMap((event) => {
      const day = bookingDate(event?.date);
      const time = typeof event?.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(event.time) ? event.time : "";
      const title = nonempty(event?.title) || t(event?.title);
      if (!day || !title) return [];
      const dateTime = time ? `${event.date}T${time}` : event.date;
      return [{ dateTime, when: [day, time].filter(Boolean).join(" · "), title, detail: nonempty(event.detail) || t(event.detail) }];
    }).sort((a, b) => a.dateTime.localeCompare(b.dateTime));
    if (!rows.length) return null;
    const list = el("ol", "g2-timeline");
    rows.forEach((row) => {
      const item = el("li", "g2-step");
      const time = el("time", "g2-step-when", row.when);
      time.dateTime = row.dateTime;
      item.append(time, el("p", "g2-step-text", row.title));
      if (row.detail) item.append(el("p", "g2-p", row.detail));
      list.append(item);
    });
    return list;
  }

  /* ---------- blocks (same types as v1) ---------- */
  function renderBlock(b) {
    switch (b.type) {
      case "p": { const s = t(b.text); return s ? rich("p", "g2-p", s) : null; }
      case "note": { const s = t(b.text); return s ? rich("p", "g2-note", s) : null; }
      case "h": { const s = t(b.text || UI[b.label]); return s ? el("h2", "g2-h", s) : null; }
      case "guest-form": return b.form === "preStock" ? preStockForm() : guestForm(b.form);
      case "rules-acceptance": return rulesAcceptance();
      case "list": {
        const items = (b.items || []).map(t).filter(Boolean);
        if (!items.length) return null;
        const ul = el("ul", "g2-list");
        items.forEach((s) => ul.append(rich("li", "", s)));
        return ul;
      }
      case "facts": {
        const rows = (b.rows || []).filter((r) => t(r.label) && t(r.value));
        if (!rows.length) return null;
        // A long unbroken value (a web address, an email) would break mid-word in a half-row box:
        // then every box of the group takes the whole row, one under the other.
        const wide = b.stack || rows.some((r) => /\S{17,}/.test(t(r.value)));
        const dl = el("dl", wide ? "g2-facts g2-facts--stack" : "g2-facts");
        rows.forEach((r) => {
          const row = el("div", "g2-fact");
          // "url" (https) makes the value a link that opens in a new tab.
          const dd = el("dd");
          const href = safeUrl(typeof r.url === "string" ? r.url : r.url && r.url[lang]);
          if (href) {
            const a = el("a", "g2-fact-link", t(r.value));
            a.href = href; a.target = "_blank"; a.rel = "noopener";
            dd.append(a);
          } else dd.textContent = t(r.value);
          row.append(el("dt", "", t(r.label)), dd);
          dl.append(row);
        });
        return dl;
      }
      case "timeline": {
        const events = b.source === "booking" ? bookingTimeline() : null;
        if (events) return events;
        const rows = (b.rows || []).filter((r) => t(r.when) && t(r.text));
        if (!rows.length) return null;
        const ol = el("ol", "g2-timeline");
        rows.forEach((r) => {
          const li = el("li", "g2-step");
          li.append(el("p", "g2-step-when", t(r.when)), rich("p", "g2-step-text", t(r.text)));
          ol.append(li);
        });
        return ol;
      }
      case "services": {
        const items = (b.items || []).filter((s) => t(s.title));
        if (!items.length) return null;
        const ul = el("ul", "g2-services");
        items.forEach((s) => {
          const li = el("li", "g2-service");
          li.append(el("h3", "g2-service-title", t(s.title)));
          if (t(s.text)) li.append(rich("p", "g2-service-text", t(s.text)));
          const price = servicePrice(s.price);
          if (price) li.append(el("p", "g2-service-price", price));
          if (data.whatsapp) li.append(waButton(t(data.ui.askWhatsapp), requestHref(t(s.title)), true));
          ul.append(li);
        });
        const vatRate = data.extras?.vatRate;
        if (!Number.isFinite(vatRate)) return ul;
        const wrap = el("div", "g2-catalog");
        wrap.append(ul, el("p", "g2-tax", t(UI.ratesNote).replace("{vat}", percent(vatRate))));
        return wrap;
      }
      case "wa": {
        const label = t(b.label);
        if (!label) return null;
        const message = t(b.message);
        const wrap = el("p", "g2-cta");
        wrap.append(waButton(label, message || b.general ? waHref(message || t(data.whatsappGeneral)) : waTopicHref(t(b.topic))));
        return wrap;
      }
      case "link": {
        const p = el("p", "g2-cta");
        const a = el("a", "g2-btn g2-btn--ghost", t(b.label));
        a.href = routeHash(b.section);
        p.append(a);
        return p;
      }
      case "map": {
        const url = safeUrl(b.url);
        if (!url) return null;
        const p = el("p", "g2-cta");
        const a = el("a", "g2-btn g2-btn--ghost");
        a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.append(icon("around", "g2-btn-icon"), el("span", "", t(data.ui.openMap)));
        p.append(a);
        return p;
      }
      case "menus": {
        const links = (data.menus || []).map((m) => {
          const href = m.section ? routeHash(m.section) : menuUrl(typeof m.url === "string" ? m.url : m.url && m.url[lang]);
          return href && t(m.title) ? { title: t(m.title), href, internal: !!m.section } : null;
        }).filter(Boolean);
        if (!links.length) return null;
        const ul = el("ul", "g2-rows");
        links.forEach(({ title, href, internal }) => {
          const li = el("li");
          const a = el("a", "g2-row");
          a.href = href;
          if (!internal) {
            a.target = "_blank";
            a.rel = "noopener noreferrer";
          }
          a.append(icon("menus"), el("span", "g2-row-title", title),
            el("span", "g2-row-cta", t(internal ? data.ui.openMenu : data.ui.openPdf)));
          li.append(a);
          ul.append(li);
        });
        return ul;
      }
      case "shopping": return el("div", "g2-shopping");
      case "spa":
      case "food-beverage":
      case "epic-experiences": return el("div");
      case "menu": {
        const category = el("section", "g2-menu-group");
        category.append(el("h2", "g2-menu-category", t(b.title)));
        const body = el("div", "g2-menu-dishes");
        if (b.text) body.append(el("p", "g2-menu-intro", t(b.text)));
        for (const group of b.groups) {
          if (group.title) body.append(el("h3", "g2-menu-subtitle", t(group.title)));

          const list = el("ul", "g2-menu-items");
          for (const item of group.items) {
            const row = el("li", "g2-menu-item");
            row.append(el("p", "g2-menu-name", t(item.title)));
            if (item.text) row.append(el("p", "g2-menu-description", t(item.text)));
            if (item.options) {
              const options = el("ul", "g2-menu-options");
              item.options.forEach((option) => options.append(el("li", "", t(option))));
              row.append(options);
            }
            list.append(row);
          }
          body.append(list);
        }
        category.append(body);
        return category;
      }
      default: return null;
    }
  }

  function renderBlocks(blocks, sectionId) {
    const out = [];
    let heading = null, under = [], hIndex = -1;
    const flush = () => {
      if (heading && under.length) out.push(heading);
      out.push(...under);
      heading = null; under = [];
    };
    for (const b of blocks || []) {
      if (b.type === "h") {
        flush(); hIndex++;
        heading = renderBlock(b);
        if (heading && sectionId) heading.id = `${sectionId}~${hIndex}`;
        continue;
      }
      const n = renderBlock(b);
      if (n) under.push(n);
    }
    flush();
    return out;
  }

  /* Sections with something to show, in data order. */
  const visibleSections = () => (data.sections || [])
    .map((s) => ({ s, title: t(s.title), body: renderBlocks(s.blocks, s.id) }))
    .filter((x) => x.title && x.body.length);

  function factValue(sectionId, label) {
    const s = (data.sections || []).find((x) => x.id === sectionId);
    for (const b of (s && s.blocks) || []) {
      if (b.type !== "facts") continue;
      const r = (b.rows || []).find((row) => (row.label && row.label.en) === label);
      if (r) return t(r.value);
    }
    return "";
  }

  /* ---------- views ---------- */
  function homeView() {
    const frag = document.createDocumentFragment();

    const hero = el("div", "g2-hero");
    if (data.hero && data.hero.image) {
      const img = el("img", "g2-hero-img");
      img.src = data.hero.image;
      if (data.hero.srcset) { img.srcset = data.hero.srcset; img.sizes = "100vw"; }
      img.alt = t(data.hero.alt); img.fetchPriority = "high";
      hero.append(img);
    }
    const copy = el("div", "g2-hero-copy");
    const names = el("div", "g2-hero-names");
    names.append(el("p", "g2-hero-kicker", t(UI.guide)), el("h1", "g2-hero-title", data.villa));
    copy.append(names, searchButton("g2-search-btn"));
    hero.append(copy);
    frag.append(hero);

    const wrap = el("div", "g2-wrap");

    /* Lo esencial */
    const ess = el("section", "g2-essentials");
    ess.id = "essentials";
    ess.setAttribute("aria-labelledby", "g2-ess-title");
    const h = el("h2", "g2-section-label", t(UI.essentials)); h.id = "g2-ess-title";
    ess.append(h);

    const times = el("div", "g2-times");
    [["Check-in", factValue("welcome", "Check-in")], ["Check-out", factValue("welcome", "Check-out")]]
      .filter(([, v]) => v)
      .forEach(([k, v]) => {
        const d = el("div", "g2-time");
        d.append(el("span", "g2-time-label", k), el("span", "g2-time-value", v));
        times.append(d);
      });
    ess.append(times);

    const wifi = el("div", "g2-wifi");
    const w = data.wifi || {};
    wifi.append(icon("wifi"));
    const wtext = el("div", "g2-wifi-text");
    wtext.append(el("span", "g2-wifi-label", t(UI.wifi)));
    if (w.network && w.password) {
      wtext.append(el("span", "g2-wifi-net", w.network), el("span", "g2-wifi-pass", w.password));
      wifi.append(wtext);
      const btn = el("button", "g2-copy", t(UI.copy));
      btn.type = "button";
      btn.addEventListener("click", () => {
        navigator.clipboard && navigator.clipboard.writeText(w.password).then(() => {
          btn.textContent = t(UI.copied);
          setTimeout(() => { btn.textContent = t(UI.copy); }, 2000);
        });
      });
      wifi.append(btn);
      ess.append(wifi);
    }
    wrap.append(ess);
    const reservationCard = bookingView();
    if (reservationCard) wrap.append(reservationCard);

    /* Tiles */
    const nav = el("nav", "g2-topics");
    nav.setAttribute("aria-labelledby", "g2-topics-title");
    const th = el("h2", "g2-section-label", t(UI.topics)); th.id = "g2-topics-title";
    const grid = el("ul", "g2-tiles");
    visibleSections().filter(({ s }) => !s.parent).forEach(({ s, title }) => {
      const li = el("li");
      const a = el("a", "g2-tile");
      a.href = routeHash(s.id);
      a.append(icon(s.id), el("span", "g2-tile-title", t(s.short) || t(SHORT[s.id]) || title));
      li.append(a);
      grid.append(li);
    });
    nav.append(th, grid);
    wrap.append(nav);

    wrap.append(el("p", "g2-help", t(UI.help)));
    frag.append(wrap);
    return frag;
  }

  function menuFilters(categories) {
    const filter = el("label", "g2-menu-filter");
    const select = el("select");
    const labels = [t(UI.fullMenu), ...categories.map((category) => category.querySelector("h2").textContent)];
    select.append(...labels.map((label) => el("option", "", label)));
    select.selectedIndex = menuCategory + 1;

    function applyFilter() {
      menuCategory = select.selectedIndex - 1;
      categories.forEach((category, index) => {
        category.hidden = menuCategory !== -1 && index !== menuCategory;
      });
    }

    select.addEventListener("change", applyFilter);
    applyFilter();
    filter.append(el("span", "", t(UI.menuFilter)), select);
    return filter;
  }

  function menuSheetActions({ id, pdfName: filename }) {
    const actions = el("div", "g2-menu-sheet-actions");
    const download = el("a", "g2-menu-sheet-download", lang === "es" ? "Descargar PDF" : "Download PDF");
    download.href = location.pathname.replace(/\/+$/, "") + `/${id}.pdf`;
    download.download = filename;
    actions.append(download);

    if (typeof navigator.share === "function" && typeof navigator.canShare === "function") {
      fetch(download.href, { credentials: "same-origin" })
        .then((response) => {
          if (!response.ok || !response.headers.get("content-type")?.startsWith("application/pdf")) return null;
          return response.blob();
        })
        .then((blob) => {
          if (!blob || !actions.isConnected) return;
          const files = [new File([blob], filename, { type: "application/pdf" })];
          if (!navigator.canShare({ files })) return;
          const share = el("button", "g2-menu-sheet-share", lang === "es" ? "Compartir PDF" : "Share PDF");
          share.type = "button";
          share.addEventListener("click", async () => {
            try {
              await navigator.share({ files });
            } catch (error) {
              if (error.name !== "AbortError") download.click();
            }
          });
          actions.append(share);
        })
        .catch(() => { /* Keep the direct download available. */ });
    }

    return actions;
  }

  function menuSheetCover(title) {
    const cover = el("header", "g2-menu-sheet-cover");
    const brand = el("div", "g2-menu-sheet-brand");
    const logo = el("img");
    logo.src = "/assets/img/brand/villa-aqua-icon.png";
    logo.alt = "";
    logo.width = 118;
    logo.height = 70;
    brand.append(logo, el("span", "", "Villa Aqua"), el("small", "", "riviera maya méxico"));
    cover.append(brand, el("h1", "g2-menu-sheet-title", title));
    return cover;
  }

  function spaDocument(menu) {
    const article = el("article", "g2-menu-sheet-document");
    article.lang = "en";
    const cover = menuSheetCover(menu.title);
    cover.append(el("p", "g2-spa-tagline", menu.tagline));

    const photo = el("img", "g2-spa-photo");
    photo.src = "/assets/img/services/villa-aqua-spa-menu.jpg";
    photo.width = 1800;
    photo.height = 600;
    photo.alt = "";

    const contents = el("nav", "g2-spa-contents");
    contents.setAttribute("aria-label", "Spa menu sections");
    const body = el("div", "g2-menu-sheet-body");
    for (const section of menu.sections) {
      const chapter = el("section", "g2-spa-section");
      const heading = el("h2", "", section.title);
      heading.id = `spa-menu~${section.id}`;
      chapter.setAttribute("aria-labelledby", heading.id);
      chapter.append(heading);

      const jump = el("a", "", section.title);
      jump.href = routeHash(heading.id);
      contents.append(jump);

      if (section.items) {
        const list = el("ul", "g2-spa-list");
        for (const item of section.items) {
          const row = el("li", "g2-spa-row");
          const detail = el("div", "g2-spa-detail");
          detail.append(el("h3", "", item.name));
          if (item.description) detail.append(el("p", "", item.description));
          const rates = el("ul", "g2-spa-rates");
          for (const [price, duration] of item.rates) {
            const rate = el("li");
            rate.append(el("span", "g2-spa-price", price));
            if (duration) rate.append(el("span", "g2-spa-duration", duration));
            rates.append(rate);
          }
          row.append(detail, rates);
          list.append(row);
        }
        chapter.append(list);
      }

      for (const note of section.notes || []) chapter.append(el("p", "g2-spa-note", note));
      body.append(chapter);
    }
    article.append(cover, photo, contents, body);
    return article;
  }

  function foodBeverageDocument(menu) {
    const article = el("article", "g2-menu-sheet-document g2-food-beverage");
    article.lang = "en";
    const cover = menuSheetCover(menu.title);
    const title = cover.querySelector("h1");
    title.append(" ", el("span", "g2-food-season", menu.season));

    const table = el("table", "g2-food-table");
    table.setAttribute("role", "table");
    table.setAttribute("aria-label", menu.title);
    const header = table.createTHead();
    header.setAttribute("role", "rowgroup");
    const headings = header.insertRow();
    headings.setAttribute("role", "row");
    for (const column of menu.columns) {
      const cell = el("th", "", column.label);
      cell.scope = "col";
      cell.setAttribute("role", "columnheader");
      if (column.note) cell.append(" ", el("span", "g2-food-column-note", column.note));
      headings.append(cell);
    }
    const rows = table.createTBody();
    rows.setAttribute("role", "rowgroup");
    for (const [service, ...values] of menu.services) {
      const row = rows.insertRow();
      row.setAttribute("role", "row");
      const name = el("th", "", service);
      name.scope = "row";
      name.setAttribute("role", "rowheader");
      row.append(name);
      values.forEach((value, index) => {
        const { label, note } = menu.columns[index + 1];
        const cell = row.insertCell();
        cell.setAttribute("role", "cell");
        const mobileLabel = el("span", "g2-food-mobile-label", label);
        mobileLabel.setAttribute("aria-hidden", "true");
        if (note) mobileLabel.append(" ", el("span", "g2-food-column-note", note));
        cell.append(mobileLabel, el("span", "g2-food-value", value));
      });
    }
    const [groceryName, groceryFee] = menu.grocery;
    const grocery = rows.insertRow();
    grocery.setAttribute("role", "row");
    const groceryHeading = el("th", "", groceryName);
    groceryHeading.scope = "row";
    groceryHeading.setAttribute("role", "rowheader");
    grocery.append(groceryHeading);
    const fee = grocery.insertCell();
    fee.colSpan = menu.columns.length - 1;
    fee.setAttribute("role", "cell");
    fee.className = "g2-food-fee";
    fee.textContent = groceryFee;

    const serviceDescription = el("section", "g2-food-description g2-spa-section");
    const heading = el("h2", "", menu.descriptionTitle);
    serviceDescription.append(heading, el("p", "g2-spa-note", menu.introduction));
    const prices = el("div", "g2-food-price-notes");
    menu.priceNotes.forEach((note) => prices.append(el("p", "g2-spa-note", note)));
    serviceDescription.append(prices);

    const responsibilities = el("dl", "g2-food-roles");
    for (const [name, ...description] of menu.descriptions) {
      const role = el("div");
      const details = el("dd");
      description.forEach((line) => details.append(el("p", "g2-spa-note", line)));
      role.append(el("dt", "", name), details);
      responsibilities.append(role);
    }
    serviceDescription.append(responsibilities);
    const schedule = el("div", "g2-food-schedule");
    menu.scheduleNotes.forEach((note) => schedule.append(el("p", "g2-spa-note", note)));
    serviceDescription.append(schedule);

    const body = el("div", "g2-menu-sheet-body");
    body.append(table, serviceDescription);
    article.append(cover, body);
    return article;
  }

  function epicPhoto(file, alt = "") {
    const photo = el("img");
    photo.src = `/assets/img/services/epic-experiences/${file}`;
    photo.alt = alt;
    return photo;
  }

  function epicIncludes(title, items) {
    const block = el("div", "g2-epic-includes");
    const list = el("ul");
    items.forEach((item) => list.append(el("li", "", item)));
    block.append(el("p", "g2-epic-label", title), list);
    return block;
  }

  function epicPrice([title, ...details]) {
    const block = el("div", "g2-epic-price");
    block.append(el("p", "g2-epic-price-title", title));
    details.forEach((detail) => block.append(el("p", "", detail)));
    return block;
  }

  function epicTastingOptions(section) {
    const options = el("div", "g2-epic-options");
    const bottles = el("div", "g2-epic-bottles");
    bottles.setAttribute("role", "img");
    bottles.setAttribute("aria-label", "Herradura Silver, Reposado, Añejo and Selección Suprema Extra Añejo bottles");
    section.bottles.forEach((file) => bottles.append(epicPhoto(file)));
    const cards = el("div", "g2-epic-option-grid");
    for (const option of section.options) {
      const card = el("div", "g2-epic-option");
      card.append(
        el("h4", "", option.title),
        el("p", "g2-epic-text", option.description),
        epicIncludes(option.includesTitle, option.includes),
        epicPrice(option.price),
      );
      cards.append(card);
    }
    options.append(bottles, el("h3", "", section.optionsTitle), cards);
    return options;
  }

  function epicDocument(menu) {
    const article = el("article", "g2-menu-sheet-document g2-epic");
    article.lang = "en";
    const hero = el("div", "g2-epic-hero");
    hero.append(epicPhoto("cover.jpg", "A plated dinner with wine and tequila"));
    const contents = el("nav", "g2-spa-contents");
    contents.setAttribute("aria-label", menu.title);
    const body = el("div", "g2-menu-sheet-body");

    for (const section of menu.sections) {
      const entry = el("section", "g2-epic-experience");
      const heading = el("h2", "", section.title);
      heading.id = `epic-experiences~${section.id}`;
      entry.setAttribute("aria-labelledby", heading.id);
      const jump = el("a", "", section.title);
      jump.href = routeHash(heading.id);
      contents.append(jump);

      const photos = el("div", "g2-epic-photos");
      section.photos.forEach(([file, alt]) => photos.append(epicPhoto(file, alt)));
      entry.append(heading, photos);
      if (section.subtitle) entry.append(el("h3", "", section.subtitle));
      section.intro.forEach((line) => entry.append(el("p", "g2-epic-text", line)));

      if (section.senses) {
        const senses = el("dl", "g2-epic-senses");
        for (const [sense, description] of section.senses) {
          const pair = el("div");
          pair.append(el("dt", "", sense), el("dd", "", description));
          senses.append(pair);
        }
        entry.append(senses);
        section.afterSenses.forEach((line) => entry.append(el("p", "g2-epic-text", line)));
        entry.append(epicTastingOptions(section));
      } else {
        const terms = el("div", "g2-epic-terms");
        const prices = el("div", "g2-epic-price-grid");
        section.prices.forEach((price) => prices.append(epicPrice(price)));
        terms.append(epicIncludes(section.includesTitle, section.includes), prices);
        entry.append(terms);
      }
      if (section.note) entry.append(el("p", "g2-epic-note", section.note));
      body.append(entry);
    }

    article.append(menuSheetCover(menu.title), hero, contents, body);
    return article;
  }

  const menuSheetRenderers = {
    spa: spaDocument,
    "food-beverage": foodBeverageDocument,
    "epic-experiences": epicDocument,
  };

  function sectionView(entry) {
    const { s, title, body } = entry;
    const frag = document.createDocumentFragment();
    const wrap = el("article", "g2-wrap g2-page");

    const back = el("a", "g2-back");
    back.href = routeHash(s.parent || "");
    back.append(icon("back", "g2-back-icon"), el("span", "", t(s.parent === "menus" ? UI.backToMenus : UI.back)));
    if (s.pdfName) {
      wrap.classList.add("g2-menu-sheet-page");
      const toolbar = el("div", "g2-menu-sheet-toolbar");
      toolbar.append(back, menuSheetActions(s));
      const [menu] = s.blocks;
      wrap.append(toolbar, menuSheetRenderers[menu.type](menu));
      return wrap;
    }
    wrap.append(back);

    const head = el("header", "g2-page-head");
    if (s.logo) {
      head.classList.add("g2-menu-head");
      const brand = el("div", "g2-menu-brand");
      const logo = el("img", "g2-menu-logo");
      logo.src = s.logo;
      logo.alt = "";
      logo.width = 118;
      logo.height = 70;
      brand.append(logo, el("span", "", data.villa));
      head.append(brand);
    } else {
      head.append(icon(s.id, "g2-page-icon"));
    }
    head.append(el("h1", "g2-page-title", title));
    wrap.append(head);

    const content = el("div", "g2-body");
    const categories = body.filter((block) => block.classList.contains("g2-menu-group"));
    if (categories.length) {
      wrap.classList.add("g2-menu-page");
      content.classList.add("g2-menu-document");
      content.append(menuFilters(categories));
    }
    content.append(...body);
    const shopping = content.querySelector(".g2-shopping");
    if (shopping) window.guestbookShopping.mount(shopping, lang, data.shopping, sendRequest);
    wrap.append(content);

    const back2 = back.cloneNode(true);
    back2.classList.add("g2-back--bottom");
    wrap.append(back2);

    frag.append(wrap);
    return frag;
  }

  function render() {
    document.documentElement.lang = lang;
    document.title = t(data.ui.title) || document.title;
    document.querySelectorAll("[data-lang]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });
    document.querySelectorAll("[data-g2-ui]").forEach((n) => {
      const s = t(UI[n.getAttribute("data-g2-ui")]);
      if (s) n.textContent = s;
    });
    let barSearch = document.querySelector(".g2-bar-search");
    if (!barSearch) {
      barSearch = searchButton("g2-bar-search");
      document.querySelector(".g2-bar").insertBefore(barSearch, document.querySelector(".g2-lang"));
    }
    barSearch.setAttribute("aria-label", t(UI.search));
    renderContacts();

    const main = document.querySelector("[data-g2-main]");
    const [id, sub] = readRoute().section.split("~");
    const home = document.querySelector("[data-g2-home]");
    home.setAttribute("href", routeHash());
    home.setAttribute("aria-label", data.villa);
    const entry = id && visibleSections().find((x) => x.s.id === id);
    if (id !== "sample-menu") menuCategory = -1;
    main.textContent = "";
    main.append(entry ? sectionView(entry) : homeView());
    document.body.classList.toggle("is-page", !!entry);
    document.body.classList.toggle("is-menu-sheet", Boolean(entry?.s?.pdfName));
    if (entry?.s?.pdfName) document.title = `${entry.title} · ${data.villa}`;
    if (id === "essentials") return document.getElementById("essentials");
    return entry && sub != null ? document.getElementById(`${id}~${sub}`) : null;
  }

  /* ---------- search ----------
     Index: one entry per section (its names) and one per heading inside it
     (heading + the text under it), in BOTH languages, so "key info" finds
     "Bienvenida" while reading in Spanish. Accents and case are ignored.
     Every word typed must appear; matches in names rank above matches in text. */
  const norm = (s) => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/<\/?b>/g, "").replace(/-/g, "").toLowerCase();
  const both = (o) => (o && typeof o === "object" ? [o.es, o.en].filter(Boolean).join(" ") : "");
  const SYNONYMS = {
    piscina: "alberca", pool: "alberca", internet: "wifi", contrasena: "wifi", password: "wifi",
    taxi: "traslado", chofer: "traslado", aeropuerto: "traslado", desayuno: "chef", comida: "chef", cena: "chef",
    perro: "mascotas", perros: "mascotas", dog: "mascotas", emergencia: "contacto", telefono: "contacto",
    masaje: "spa", massage: "spa",
  };
  let searchIndex = null;

  const menuText = (b, localize) => [
    localize(b.title),
    localize(b.text),
    ...b.groups.flatMap((group) => [
      localize(group.title),
      ...group.items.flatMap((item) => [localize(item.title), localize(item.text), ...(item.options || []).map(localize)]),
    ]),
  ].filter(Boolean).join(" · ");

  const spaText = (b) => b.sections.flatMap((section) => [
    section.title,
    ...(section.items || []).flatMap((item) => [item.name, item.description]),
    ...(section.notes || []),
  ]).filter(Boolean).join(" · ");

  const foodBeverageText = (b) => [
    b.title, b.season, ...b.services.flat(), ...b.grocery, b.introduction,
    ...b.priceNotes, ...b.descriptions.flat(), ...b.scheduleNotes,
  ].join(" · ");

  const epicText = (b) => b.sections.flatMap((section) => [
    section.title, section.subtitle, ...section.intro, ...(section.senses || []).flat(),
    ...(section.afterSenses || []), section.optionsTitle,
    ...(section.options || []).flatMap((option) => [
      option.title, option.description, option.includesTitle, ...option.includes, ...option.price,
    ]),
    section.includesTitle, ...(section.includes || []), ...(section.prices || []).flat(), section.note,
  ]).filter(Boolean).join(" · ");

  function blockText(b) {
    switch (b.type) {
      case "note":
      case "p": case "h": return both(b.text || UI[b.label]);
      case "list": return (b.items || []).map(both).join(" ");
      case "facts": return (b.rows || []).map((r) => `${both(r.label)} ${both(r.value)}`).join(" ");
      case "timeline": return b.source === "booking" ? "" : (b.rows || []).map((r) => `${both(r.when)} ${both(r.text)}`).join(" ");
      case "services": return (b.items || []).map((x) => `${both(x.title)} ${both(x.text)}`).join(" ");
      case "menus": return (data.menus || []).map((m) => both(m.title)).join(" ");
      case "menu": return menuText(b, both);
      case "spa": return spaText(b);
      case "food-beverage": return foodBeverageText(b);
      case "epic-experiences": return epicText(b);
      default: return "";
    }
  }
  function blockLocalText(b) {
    switch (b.type) {
      case "note":
      case "p": return t(b.text);
      case "list": return (b.items || []).map(t).filter(Boolean).join(" · ");
      case "facts": return (b.rows || []).map((r) => `${t(r.label)}: ${t(r.value)}`).join(" · ");
      case "timeline": return b.source === "booking" && booking?.events?.length ? "" : (b.rows || []).map((r) => `${t(r.when)}: ${t(r.text)}`).join(" · ");
      case "services": return (b.items || []).map((x) => `${t(x.title)}: ${t(x.text)}`).join(" · ");
      case "menus": return (data.menus || []).map((m) => t(m.title)).filter(Boolean).join(" · ");
      case "menu": return menuText(b, t);
      case "spa": return spaText(b);
      case "food-beverage": return foodBeverageText(b);
      case "epic-experiences": return epicText(b);
      default: return "";
    }
  }

  function buildIndex() {
    const out = [{
      essentials: true, section: { id: "welcome", title: UI.essentials }, sub: null, heading: null, blocks: [],
      names: norm(`${both(UI.essentials)} wifi internet check-in check-out llegada salida entrada horario hora key info datos clave`),
      body: "",
    }];
    visibleSections().forEach(({ s }) => {
      const names = `${both(s.title)} ${both(s.short || SHORT[s.id])}`;
      const groups = [{ h: null, i: -1, blocks: [] }];
      let i = -1;
      (s.blocks || []).forEach((b) => {
        if (b.type === "h") { i++; groups.push({ h: b, i, blocks: [] }); }
        else groups[groups.length - 1].blocks.push(b);
      });
      groups.forEach((g) => {
        if (g.h && !g.blocks.some((b) => renderBlock(b))) return; // hidden heading
        out.push({
          section: s, sub: g.h ? g.i : null, heading: g.h,
          names: norm(names + " " + (g.h ? both(g.h.text || UI[g.h.label]) : "")),
          body: norm(g.blocks.map(blockText).join(" ")),
          blocks: g.blocks,
        });
      });
    });
    return out;
  }

  function search(q) {
    const words = norm(q).split(/\s+/).filter((w) => w.length > 1 || /\d/.test(w));
    if (!words.length) return [];
    if (!searchIndex) searchIndex = buildIndex();
    const results = [];
    const terms = [...words];
    searchIndex.forEach((e) => {
      let score = 0;
      for (const w of words) {
        // Synonyms also match while typing: "pisc" already finds "alberca".
        const alts = w.length >= 3 ? Object.keys(SYNONYMS).filter((k) => k.startsWith(w)).map((k) => SYNONYMS[k]) : [];
        const inName = e.names.includes(w) || alts.some((x) => e.names.includes(x));
        const inBody = e.body.includes(w) || alts.some((x) => e.body.includes(x));
        alts.forEach((x) => { if (!terms.includes(x)) terms.push(x); });
        if (!inName && !inBody) return;
        score += inName ? 10 : 1;
      }
      if (e.sub === null) score += 0.5; // the topic itself first on ties
      results.push({ e, score, words: terms });
    });
    results.sort((a, b) => b.score - a.score);
    // One topic-level hit is enough when its section also matched by name.
    const seen = new Set();
    return results.filter((r) => {
      const key = r.e.essentials ? "essentials" : `${r.e.section.id}~${r.e.sub}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 12);
  }

  function snippet(text, words) {
    const plain = text.replace(/<\/?b>/g, "");
    const n = norm(plain); // same length as plain for precomposed (NFC) text, so indexes carry over
    let at = -1;
    for (const w of words) { at = n.indexOf(w); if (at >= 0) break; }
    if (at < 0) return plain.length > 110 ? plain.slice(0, 110).trim() + "…" : plain;
    const start = Math.max(0, at - 40);
    const end = Math.min(plain.length, at + 80);
    return (start > 0 ? "…" : "") + plain.slice(start, end).trim() + (end < plain.length ? "…" : "");
  }
  function highlight(node, text, words) {
    const n = norm(text);
    const ranges = [];
    words.forEach((w) => {
      let i = n.indexOf(w);
      while (i >= 0) { ranges.push([i, i + w.length]); i = n.indexOf(w, i + w.length); }
    });
    ranges.sort((a, b) => a[0] - b[0]);
    let pos = 0;
    ranges.forEach(([a, b]) => {
      if (a < pos) return;
      node.append(document.createTextNode(text.slice(pos, a)), el("mark", "", text.slice(a, b)));
      pos = b;
    });
    node.append(document.createTextNode(text.slice(pos)));
    return node;
  }

  function searchButton(cls) {
    const b = el("button", cls);
    b.type = "button";
    b.setAttribute("aria-label", t(UI.search));
    b.append(icon("search", "g2-search-icon"));
    b.addEventListener("click", openSearch);
    return b;
  }

  /* Search screen: a modal <dialog>, full height on phones.
     - Its height follows window.visualViewport, so the on-screen keyboard
       (iPhone, iPad, Android) never covers the last results: they scroll.
     - The page behind doesn't scroll while it's open.
     - The keyboard's "Search"/Enter key, or starting to scroll the results,
       hides the keyboard so the whole list shows; it doesn't jump away.
     - It takes one history step: Android's back button (or a swipe back)
       closes the search instead of leaving the guide. */
  let dialog = null;
  let closingTo = null; // a result's hash, when a result closed the search

  function fitToViewport() {
    if (!dialog || !dialog.open) return;
    const vv = window.visualViewport;
    if (!vv) return;
    dialog.style.height = `${Math.round(vv.height)}px`;
    dialog.style.top = `${Math.round(vv.offsetTop)}px`;
  }

  function openSearch() {
    if (!dialog) {
      dialog = el("dialog", "g2-search");
      dialog.innerHTML = '<form class="g2-search-head" role="search"></form><div class="g2-search-results" aria-live="polite"></div>';
      const form = dialog.querySelector("form");
      const results = dialog.querySelector(".g2-search-results");
      const field = el("label", "g2-search-field");
      field.append(icon("search", "g2-search-icon"));
      const input = el("input");
      input.type = "search"; input.autocomplete = "off"; input.enterKeyHint = "search";
      input.setAttribute("autocapitalize", "off"); input.setAttribute("autocorrect", "off"); input.spellcheck = false;
      field.append(input);
      const close = el("button", "g2-search-close");
      close.type = "button";
      close.append(icon("close", "g2-search-icon"));
      close.addEventListener("click", () => dialog.close());
      form.append(field, close);
      form.addEventListener("submit", (e) => { e.preventDefault(); input.blur(); });
      input.addEventListener("input", () => showResults(input.value));
      results.addEventListener("touchmove", () => { if (document.activeElement === input) input.blur(); }, { passive: true });
      dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
      dialog.addEventListener("close", () => {
        document.documentElement.classList.remove("g2-lock");
        if (window.visualViewport) {
          window.visualViewport.removeEventListener("resize", fitToViewport);
          window.visualViewport.removeEventListener("scroll", fitToViewport);
        }
        dialog.style.height = ""; dialog.style.top = "";
        const to = closingTo;
        closingTo = null;
        if (to !== null) {
          // Replace the search's history step with the result's place.
          history.replaceState(null, "", to || location.pathname + location.search);
          onRoute(true);
        } else if (history.state && history.state.g2search) {
          history.back();
        }
      });
      document.body.append(dialog);
    }
    const input = dialog.querySelector("input");
    input.placeholder = t(UI.searchPlaceholder);
    input.setAttribute("aria-label", t(UI.search));
    dialog.querySelector(".g2-search-close").setAttribute("aria-label", t(UI.close));
    input.value = "";
    showResults("");
    document.documentElement.classList.add("g2-lock");
    history.pushState({ g2search: true }, "", location.href);
    dialog.showModal();
    input.focus(); // same tap as the button: iOS opens the keyboard
    dialog.querySelector(".g2-search-results").scrollTop = 0;
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", fitToViewport);
      window.visualViewport.addEventListener("scroll", fitToViewport);
      fitToViewport();
    }
  }

  function showResults(q) {
    const box = dialog.querySelector(".g2-search-results");
    box.textContent = "";
    if (!q.trim()) { box.append(el("p", "g2-search-hint", t(UI.searchHint))); return; }
    const res = search(q);
    if (!res.length) {
      const p = el("p", "g2-search-hint", t(UI.searchNone));
      const wrap = el("p", "g2-cta");
      wrap.append(waButton("WhatsApp", waHref(`${t(data.whatsappGreeting)} ${q.trim()}.`)));
      box.append(p, wrap);
      return;
    }
    const ul = el("ul", "g2-results");
    res.forEach(({ e, words }) => {
      const li = el("li");
      const a = el("a", "g2-result");
      a.href = routeHash(e.essentials ? "essentials" : `${e.section.id}${e.sub !== null ? "~" + e.sub : ""}`);
      a.append(icon(e.section.id));
      const txt = el("span", "g2-result-text");
      const where = el("span", "g2-result-title");
      highlight(where, e.heading ? `${t(e.section.title)} › ${t(e.heading.text || UI[e.heading.label])}` : t(e.section.title), words);
      txt.append(where);
      const local = e.blocks.map(blockLocalText).filter(Boolean).join(" · ");
      if (e.essentials) {
        const w = data.wifi || {};
        const parts = [`Check-in ${factValue("welcome", "Check-in")}`, `Check-out ${factValue("welcome", "Check-out")}`, ...(w.network && w.password ? [`WiFi: ${w.network}`] : [])];
        txt.append(highlight(el("span", "g2-result-snippet"), parts.join(" · "), words));
      }
      if (local) txt.append(highlight(el("span", "g2-result-snippet"), snippet(local, words), words));
      a.append(txt);
      a.addEventListener("click", (ev) => {
        ev.preventDefault();
        closingTo = a.hash;
        dialog.close();
      });
      li.append(a);
      ul.append(li);
    });
    box.append(ul);
  }

  function setLang(next) {
    if (!LANGS.includes(next) || next === lang) return;
    lang = next;
    searchIndex = null;
    lastRoute = null;
    try { localStorage.setItem("mlsLang", lang); } catch (e) { /* storage blocked */ }
    render();
  }

  function init() {
    document.querySelectorAll("[data-lang]").forEach((b) => {
      b.addEventListener("click", () => setLang(b.getAttribute("data-lang")));
    });
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[data-g2-home], a.g2-back');
      if (!a) return;
      e.preventDefault();
      const hash = a.matches(".g2-back") ? a.hash || "#" : routeHash("", readRoute().code);
      const target = hash === "#" ? location.pathname + location.search : hash;
      if (location.hash !== (hash === "#" ? "" : hash)) history.pushState(null, "", target);
      onRoute();
    });
    window.addEventListener("hashchange", onRoute);
    window.addEventListener("popstate", () => {
      // Back while searching (Android button, iOS swipe) closes the search only.
      if (dialog && dialog.open) { dialog.close(); return; }
      onRoute();
    });

    const dataUrl = location.pathname.replace(/\/+$/, "") + "/data.json";
    fetch(dataUrl, { credentials: "same-origin", cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((json) => { data = json; onRoute(); })
      .catch(() => {
        const main = document.querySelector("[data-g2-main]");
        const p = el("p", "g2-p g2-error");
        p.textContent = "Esta guía no se pudo cargar / This guide could not be loaded.";
        main.append(p);
      });
  }

  /* popstate and hashchange can both fire for one move: render once. */
  let lastRoute = null;
  async function onRoute(force) {
    if (!data) return;
    const route = location.hash;
    if (route === lastRoute && force !== true) return;
    lastRoute = route;
    const { code } = readRoute();
    if (code !== bookingCode) {
      booking = null;
      bookingId = "";
      searchIndex = null;
      if (dialog?.open) showResults("");
      bookingCode = code;
      bookingStatus = "";
      pendingBooking = code ? readBooking(code).catch(() => null) : null;
      if (pendingBooking) render();
    }
    const pending = pendingBooking;
    if (pending) {
      const result = await pending;
      if (location.hash !== route || pendingBooking !== pending) return;
      pendingBooking = null;
      booking = result?.details || null;
      bookingId = result?.id || "";
      searchIndex = null;
      bookingStatus = result ? "" : "invalid";
    }
    if (location.hash !== route) return;
    const target = render();
    // "instant": styles.css sets smooth scrolling site-wide.
    if (target) {
      if (document.body.classList.contains("is-menu-sheet")) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      }
      const y = target.getBoundingClientRect().top + window.scrollY - document.querySelector(".g2-bar").offsetHeight - 16;
      window.scrollTo({ top: y, behavior: "instant" });
      target.classList.add("is-target");
      setTimeout(() => target.classList.remove("is-target"), 2200);
    } else window.scrollTo({ top: 0, behavior: "instant" });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
