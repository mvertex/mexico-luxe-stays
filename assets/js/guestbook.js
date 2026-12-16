/* Guest Book renderer (guestbook/<villa>.html). Generic: holds no villa
   content. The page's content is a JSON file the middleware serves at
   <page URL>/data.json (see GUESTBOOKS in middleware.js).

   Rules:
   - Every text is { es, en }. A text missing in the current language hides
     its item; a list with no items, or a heading with nothing under it,
     hides; a section with nothing left hides (and leaves the contents list).
   - Language: ?lang=es|en, else the site's saved choice (localStorage
     "mlsLang", shared with the main site), else the browser's language.
   - WhatsApp buttons open wa.me with the message already written.
   - Menus: links from data "menus"; empty links hide, all empty hides the
     section. Links open in a new tab, without sending the page address. */
(function () {
  "use strict";

  const LANGS = ["es", "en"];
  let data = null;
  let lang = pickLang();

  function pickLang() {
    const q = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(q)) return q;
    try {
      const saved = localStorage.getItem("mlsLang");
      if (LANGS.includes(saved)) return saved;
    } catch (e) { /* storage blocked */ }
    return /^es\b/i.test(navigator.language || "") ? "es" : "en";
  }

  /* ---------- helpers ---------- */
  const t = (obj) => (obj && typeof obj === "object" ? (obj[lang] || "").trim() : "");
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  /* Text may hold <b>…</b> and nothing else: everything is escaped first. */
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

  function waHref(message) {
    return `https://wa.me/${encodeURIComponent(data.whatsapp)}?text=${encodeURIComponent(message)}`;
  }
  function waTopicHref(topic) {
    return waHref(`${t(data.whatsappGreeting)} ${topic}.`);
  }
  function waButton(label, href, cls) {
    const a = el("a", `btn btn-solid gb-wa-btn ${cls || ""}`.trim());
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Z"/></svg>';
    a.append(el("span", "", label));
    return a;
  }

  /* ---------- blocks ---------- */
  function renderBlock(b) {
    switch (b.type) {
      case "p": {
        const s = t(b.text);
        return s ? rich("p", "gb-p", s) : null;
      }
      case "h": {
        const s = t(b.text);
        return s ? el("h3", "gb-h", s) : null;
      }
      case "list": {
        const items = (b.items || []).map(t).filter(Boolean);
        if (!items.length) return null;
        const ul = el("ul", "gb-list");
        items.forEach((s) => ul.append(rich("li", "", s)));
        return ul;
      }
      case "facts": {
        const rows = (b.rows || []).filter((r) => t(r.label) && t(r.value));
        if (!rows.length) return null;
        // A long unbroken value (a web address, an email) would break mid-word in a half-row box:
        // then every box of the group takes the whole row, one under the other.
        const wide = rows.some((r) => /\S{17,}/.test(t(r.value)));
        const dl = el("dl", wide ? "gb-facts gb-facts--stack" : "gb-facts");
        rows.forEach((r) => {
          const row = el("div", "gb-fact");
          // "url" (https) makes the value a link that opens in a new tab.
          const dd = el("dd");
          const href = safeUrl(typeof r.url === "string" ? r.url : r.url && r.url[lang]);
          if (href) {
            const a = el("a", "gb-fact-link", t(r.value));
            a.href = href; a.target = "_blank"; a.rel = "noopener";
            dd.append(a);
          } else dd.textContent = t(r.value);
          row.append(el("dt", "", t(r.label)), dd);
          dl.append(row);
        });
        return dl;
      }
      case "timeline": {
        const rows = (b.rows || []).filter((r) => t(r.when) && t(r.text));
        if (!rows.length) return null;
        const ol = el("ol", "gb-timeline");
        rows.forEach((r) => {
          const li = el("li", "gb-step");
          li.append(el("p", "gb-step-when", t(r.when)), rich("p", "gb-step-text", t(r.text)));
          ol.append(li);
        });
        return ol;
      }
      case "services": {
        const items = (b.items || []).filter((s) => t(s.title));
        if (!items.length) return null;
        const ul = el("ul", "gb-services");
        items.forEach((s) => {
          const li = el("li", "gb-service");
          li.append(el("h3", "gb-service-title", t(s.title)));
          if (t(s.text)) li.append(rich("p", "gb-service-text", t(s.text)));
          li.append(waButton(t(data.ui.askWhatsapp), waTopicHref(t(s.topic) || t(s.title).toLowerCase()), "gb-wa-btn--small"));
          ul.append(li);
        });
        return ul;
      }
      case "wa": {
        const label = t(b.label);
        if (!label) return null;
        const message = t(b.message);
        const href = message || b.general ? waHref(message || t(data.whatsappGeneral)) : waTopicHref(t(b.topic));
        const wrap = el("p", "gb-cta");
        wrap.append(waButton(label, href));
        return wrap;
      }
      case "map": {
        const url = safeUrl(b.url);
        if (!url) return null;
        const p = el("p", "gb-cta");
        const a = el("a", "btn btn-ghost gb-map-btn", t(data.ui.openMap));
        a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
        p.append(a);
        return p;
      }
      case "menus": {
        const links = (data.menus || []).map((m) => {
          const url = menuUrl(typeof m.url === "string" ? m.url : m.url && m.url[lang]);
          return url && t(m.title) ? { title: t(m.title), url } : null;
        }).filter(Boolean);
        if (!links.length) return null;
        const ul = el("ul", "gb-pdfs");
        links.forEach((m) => {
          const li = el("li");
          const a = el("a", "gb-pdf");
          a.href = m.url; a.target = "_blank"; a.rel = "noopener";
          a.append(el("span", "gb-pdf-title", m.title), el("span", "gb-pdf-cta", t(data.ui.openPdf)));
          li.append(a);
          ul.append(li);
        });
        return ul;
      }
      default:
        return null;
    }
  }

  /* Blocks after a heading belong to it: a heading with nothing under it hides. */
  function renderBlocks(blocks) {
    const out = [];
    let heading = null;
    let under = [];
    const flush = () => {
      if (heading && under.length) out.push(heading);
      out.push(...under);
      heading = null; under = [];
    };
    for (const b of blocks || []) {
      if (b.type === "h") { flush(); heading = renderBlock(b); continue; }
      const n = renderBlock(b);
      if (n) under.push(n);
    }
    flush();
    return out;
  }

  /* ---------- page ---------- */
  const openState = {};

  function render() {
    document.documentElement.lang = lang;
    document.title = t(data.ui.title) || document.title;

    document.querySelectorAll("[data-gb-ui]").forEach((n) => {
      const s = t(data.ui[n.getAttribute("data-gb-ui")]);
      if (s) n.textContent = s;
    });
    document.querySelectorAll("[data-lang]").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === lang));
    });
    const langGroup = document.querySelector("[data-gb-lang]");
    if (langGroup) langGroup.setAttribute("aria-label", t(data.ui.langLabel) || "Language");
    const top = document.querySelector("[data-gb-wa-top]");
    if (top) top.href = waHref(t(data.whatsappGeneral));
    const hero = document.querySelector("[data-gb-hero]");
    if (hero && data.hero) hero.alt = t(data.hero.alt);

    const holder = document.querySelector("[data-gb-sections]");
    const toc = document.querySelector("[data-gb-toc]");
    holder.textContent = "";
    toc.textContent = "";

    (data.sections || []).forEach((s) => {
      const title = t(s.title);
      const body = renderBlocks(s.blocks);
      if (!title || !body.length) return; // no content: the section hides

      const det = el("details", "gb-section");
      det.id = s.id;
      const isOpen = s.id in openState ? openState[s.id] : !!s.open;
      if (isOpen) det.open = true;
      det.addEventListener("toggle", () => { openState[s.id] = det.open; updateToggleAll(); });

      const sum = el("summary", "gb-summary");
      if (s.image) {
        const img = el("img", "gb-summary-img");
        img.src = s.image; img.alt = ""; img.loading = "lazy"; img.decoding = "async";
        img.width = 96; img.height = 96;
        sum.append(img);
      }
      sum.append(el("h2", "gb-summary-title", title));
      const chev = el("span", "gb-chevron");
      chev.setAttribute("aria-hidden", "true");
      sum.append(chev);

      const content = el("div", "gb-body");
      content.append(...body);
      det.append(sum, content);
      holder.append(det);

      const li = el("li");
      const a = el("a", "", title);
      a.href = `#${s.id}`;
      a.addEventListener("click", () => { det.open = true; });
      li.append(a);
      toc.append(li);
    });

    document.querySelector(".gb-toc").hidden = !toc.children.length;
    updateToggleAll();
  }

  function updateToggleAll() {
    const btn = document.querySelector("[data-gb-toggle-all]");
    if (!btn || !data) return;
    const all = [...document.querySelectorAll(".gb-section")];
    const anyClosed = all.some((d) => !d.open);
    btn.textContent = t(anyClosed ? data.ui.expandAll : data.ui.collapseAll);
    btn.dataset.action = anyClosed ? "open" : "close";
  }

  function setLang(next) {
    if (!LANGS.includes(next) || next === lang) return;
    lang = next;
    try { localStorage.setItem("mlsLang", lang); } catch (e) { /* storage blocked */ }
    const url = new URL(location.href);
    if (url.searchParams.has("lang")) { url.searchParams.set("lang", lang); history.replaceState(null, "", url); }
    render();
  }

  function init() {
    document.querySelectorAll("[data-lang]").forEach((b) => {
      b.addEventListener("click", () => setLang(b.getAttribute("data-lang")));
    });
    const toggleAll = document.querySelector("[data-gb-toggle-all]");
    toggleAll.addEventListener("click", () => {
      const open = toggleAll.dataset.action === "open";
      document.querySelectorAll(".gb-section").forEach((d) => { d.open = open; });
    });

    // The page is /<slug> or /<slug>/; its data is /<slug>/data.json.
    const dataUrl = location.pathname.replace(/\/+$/, "") + "/data.json";
    fetch(dataUrl, { credentials: "same-origin", cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((json) => {
        data = json;
        render();
        if (location.hash) {
          const target = document.getElementById(location.hash.slice(1));
          if (target && target.tagName === "DETAILS") { target.open = true; target.scrollIntoView(); }
        }
      })
      .catch(() => {
        const holder = document.querySelector("[data-gb-sections]");
        const p = el("p", "gb-p gb-error");
        p.innerHTML = 'Esta guía no se pudo cargar / This guide could not be loaded. WhatsApp: <a href="https://wa.me/529848079475" rel="noopener noreferrer">+52 984 807 9475</a>';
        holder.append(p);
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
