(function () {
  "use strict";

  const labels = {
    intro: ["Envía tu lista al menos 3 días antes de llegar. Los productos están sujetos a disponibilidad y los precios se determinan al comprarlos. Se aplica un cargo de entrega del 20 %.",
      "Send your list at least 3 days before arrival. Items are subject to availability and prices are set at the time of purchase. A 20% delivery fee applies."],
    reservation: ["Datos de la reserva", "Reservation details"],
    bookingName: ["Nombre de quien reservó", "Name on the reservation"],
    arrival: ["Fecha de llegada", "Arrival date"],
    chooseDate: ["Seleccionar fecha", "Select date"],
    missingDate: ["Selecciona tu fecha de llegada.", "Select your arrival date."],
    previousMonth: ["Mes anterior", "Previous month"],
    nextMonth: ["Mes siguiente", "Next month"],
    closeCalendar: ["Cerrar calendario", "Close calendar"],
    products: ["Productos", "Products"],
    inlineHint: ["Escribe la cantidad de lo que quieras pedir.", "Enter a quantity for each item you want."],
    item: ["Producto", "Item"],
    details: ["Marca y nota", "Brand and note"],
    addExtra: ["Añadir otro producto", "Add another product"],
    extraLimit: ["Puedes añadir hasta 20 productos adicionales.", "You can add up to 20 extra items."],
    remove: ["Quitar", "Remove"],
    extra: ["Producto adicional", "Additional product"],
    name: ["Nombre del producto", "Product name"],
    quantity: ["Cantidad", "Quantity"],
    unit: ["Unidad", "Unit"],
    brand: ["Marca o tipo", "Brand or type"],
    note: ["Nota", "Note"],
    notes: ["Notas generales", "General notes"],
    notesOptional: ["Notas generales (opcional)", "General notes (optional)"],
    review: ["Revisar pedido", "Review order"],
    empty: ["Indica la cantidad de al menos un producto.", "Enter a quantity for at least one item."],
    orderTitle: ["Lista de compras", "Grocery list"],
    summary: ["Resumen del pedido", "Order summary"],
    edit: ["Editar pedido", "Edit order"],
    send: ["Enviar", "Send"],
    opened: ["Se abrió WhatsApp con tu pedido. Pulsa enviar ahí para que nos llegue.",
      "WhatsApp opened with your order. Tap send there so we receive it."],
  };
  const units = {
    piece: ["pieza(s)", "piece(s)"], pack: ["paquete(s)", "pack(s)"],
    kg: ["kg", "kg"], lb: ["lb", "lb"], liter: ["L", "L"], bottle: ["botella(s)", "bottle(s)"],
  };
  const order = { bookingName: "", arrival: "", notes: "", items: [] };
  const shortUnits = { ...units, piece: ["pz.", "pc"], pack: ["paq.", "pkg"], bottle: ["bot.", "btl"] };
  const expanded = new Set(["produce"]);
  const expandedRows = new WeakSet();
  let view;
  let step = "edit";
  let status = "";

  const say = (key) => labels[key][view.lang === "es" ? 0 : 1];
  const local = (value) => value[view.lang];

  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function button(key, action, className = "g2-shopping-action") {
    const node = el("button", say(key), className);
    node.type = "button";
    if (action) node.addEventListener("click", action);
    return node;
  }

  function field(model, key, options = {}) {
    const { type = "text", maxLength, required, choices, labelKey = key, itemName } = options;
    const label = el("label", "", "g2-shopping-field");
    const control = el(choices ? "select" : type === "textarea" ? "textarea" : "input");
    if (control.tagName === "INPUT") control.type = type;
    if (choices) {
      for (const [value, text] of Object.entries(choices)) {
        const option = el("option", text[view.lang === "es" ? 0 : 1]);
        option.value = value;
        control.append(option);
      }
    }
    if (key === "quantity") Object.assign(control, { min: "0.001", max: "9999", step: "any", inputMode: "decimal" });
    if (itemName) control.setAttribute("aria-label", `${say(labelKey)} · ${itemName}`);
    if (maxLength) control.maxLength = maxLength;
    if (required && type === "text" && !choices) control.pattern = ".*\\S.*";
    control.required = !!required;
    control.value = model[key];
    control.addEventListener("input", () => { model[key] = control.value; });
    label.append(el("span", say(labelKey)), control);
    return label;
  }

  function itemFields(item, name, remove) {
    const group = el("fieldset", "", "g2-shopping-item-fields");
    group.append(el("legend", name));
    if (item.product === null) group.append(field(item, "name", { maxLength: 120, required: true }));
    const amount = el("div", "", "g2-shopping-amount");
    amount.append(field(item, "quantity", { type: "number", required: true }), field(item, "unit", { choices: units }));
    const removeButton = button("remove", remove, "g2-shopping-link");
    removeButton.setAttribute("aria-label", `${say("remove")} · ${name}`);
    group.append(amount, field(item, "brand", { maxLength: 120 }), field(item, "note", { maxLength: 300 }), removeButton);
    return group;
  }

  function newItem(category, product) {
    const item = { category: category.id, product, quantity: product === null ? "1" : "", unit: "piece", brand: "", note: "" };
    if (product === null) item.name = "";
    order.items.push(item);
    return item;
  }

  function removeItem(item) {
    order.items.splice(order.items.indexOf(item), 1);
  }

  function productRow(category, name, index) {
    const row = el("li", "", "g2-shopping-item");
    const title = local(name);
    const item = order.items.find((item) => item.category === category.id && item.product === index)
      || newItem(category, index);
    const amount = el("div", "", "g2-shopping-amount");
    const quantity = field(item, "quantity", { itemName: title, type: "number" });
    amount.append(quantity, field(item, "unit", { itemName: title, choices: shortUnits }));

    const details = el("div", "", "g2-shopping-details");
    details.id = `shopping-${category.id}-${index}`;
    details.append(field(item, "brand", { itemName: title, maxLength: 120 }),
      field(item, "note", { itemName: title, maxLength: 300 }));
    const toggle = el("button", "…", "g2-shopping-details-toggle");
    toggle.type = "button";
    toggle.setAttribute("aria-label", `${say("details")} · ${title}`);
    toggle.setAttribute("aria-controls", details.id);
    toggle.setAttribute("aria-expanded", String(expandedRows.has(item)));
    toggle.addEventListener("click", () => {
      if (expandedRows.has(item)) expandedRows.delete(item);
      else expandedRows.add(item);
      toggle.setAttribute("aria-expanded", String(expandedRows.has(item)));
    });

    function reflectInputs() {
      const hasDetails = Boolean(item.brand.trim() || item.note.trim());
      quantity.querySelector("input").required = hasDetails;
      row.classList.toggle("has-details", hasDetails);
      row.classList.toggle("has-quantity", Boolean(item.quantity));
    }
    row.append(el("span", title, "g2-shopping-item-name"), amount, toggle, details);
    row.addEventListener("input", reflectInputs);
    reflectInputs();
    return row;
  }

  const selectedItems = () => order.items.filter((item) => item.product === null || item.quantity !== "");

  function categoryPanel(category) {
    const details = el("details", "", "g2-shopping-category");
    details.open = expanded.has(category.id);
    details.addEventListener("toggle", () => {
      if (details.open) expanded.add(category.id);
      else expanded.delete(category.id);
    });
    const list = el("ul", "", "g2-shopping-list");
    const columns = el("div", "", "g2-shopping-columns");
    columns.setAttribute("aria-hidden", "true");
    columns.append(...["item", "quantity", "unit", "brand", "note"].map((key) => el("span", say(key))));
    category.items.forEach((name, index) => list.append(productRow(category, name, index)));

    const extras = el("div", "", "g2-shopping-extras");
    const message = el("p", "", "g2-shopping-status");
    message.setAttribute("role", "status");
    const add = button("addExtra", () => {
      if (order.items.filter(({ product }) => product === null).length >= 20) {
        message.textContent = say("extraLimit");
        return;
      }
      appendExtra(newItem(category, null)).querySelector("input").focus();
    }, "g2-shopping-link");

    function appendExtra(item) {
      const row = itemFields(item, say("extra"), () => {
        removeItem(item);
        row.remove();
        message.textContent = "";
        add.focus();
      });
      extras.append(row);
      return row;
    }

    order.items.filter((item) => item.product === null && item.category === category.id).forEach(appendExtra);
    details.append(el("summary", local(category.title)));
    if (category.items.length) details.append(columns, list);
    details.append(extras, add, message);
    return details;
  }

  const readDate = (value) => new Date(value + "T00:00:00Z");
  const dateKey = (date) => date.toISOString().slice(0, 10);
  const prettyDate = (value) => new Intl.DateTimeFormat(view.lang, { dateStyle: "long", timeZone: "UTC" })
    .format(readDate(value));

  function arrivalField() {
    const field = el("div", "", "g2-shopping-field g2-arrival");
    const label = el("span", say("arrival"));
    label.id = "g2-arrival-label";
    const trigger = button("chooseDate", open, "g2-arrival-trigger");
    const value = el("span");
    value.id = "g2-arrival-value";
    const icon = el("span", "", "g2-arrival-icon");
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h.01m4 0h.01m4 0h.01"/></svg>';
    trigger.replaceChildren(value, icon);
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-labelledby", `${label.id} ${value.id}`);
    const error = el("p", "", "g2-arrival-error");
    error.id = "g2-arrival-error";
    error.setAttribute("role", "alert");
    trigger.setAttribute("aria-describedby", error.id);

    const dialog = el("dialog", "", "g2-calendar");
    const heading = el("h2", say("arrival"));
    heading.id = "g2-calendar-heading";
    dialog.setAttribute("aria-labelledby", heading.id);
    const close = button("closeCalendar", () => dialog.close(), "g2-calendar-control");
    close.textContent = "×";
    close.setAttribute("aria-label", say("closeCalendar"));
    const header = el("div", "", "g2-calendar-header");
    header.append(heading, close);
    const month = el("p", "", "g2-calendar-month");
    month.setAttribute("aria-live", "polite");
    const nav = el("div", "", "g2-calendar-nav");
    const arrow = (key, glyph, delta) => {
      const control = button(key, () => {
        shown = moveMonth(shown, delta);
        renderDays();
      }, "g2-calendar-control");
      control.textContent = glyph;
      control.setAttribute("aria-label", say(key));
      return control;
    };
    const previous = arrow("previousMonth", "‹", -1);
    const next = arrow("nextMonth", "›", 1);
    nav.append(previous, month, next);
    const weekdays = el("div", "", "g2-calendar-weekdays");
    weekdays.setAttribute("aria-hidden", "true");
    const days = el("div", "", "g2-calendar-days");
    const weekStart = view.lang === "es" ? 1 : 0;
    const weekdayFormat = new Intl.DateTimeFormat(view.lang, { weekday: "short", timeZone: "UTC" });
    const monthFormat = new Intl.DateTimeFormat(view.lang, { month: "long", year: "numeric", timeZone: "UTC" });
    const dayFormat = new Intl.DateTimeFormat(view.lang, { dateStyle: "full", timeZone: "UTC" });
    for (let i = 0; i < 7; i++) {
      weekdays.append(el("span", weekdayFormat.format(new Date(Date.UTC(2024, 0, 7 + weekStart + i)))));
    }
    dialog.append(header, nav, weekdays, days);
    dialog.addEventListener("click", (event) => {
      if (event.target !== dialog) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });

    let shown;
    let today;
    function open() {
      const now = new Date();
      today = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
      shown = order.arrival ? readDate(order.arrival) : today;
      const active = renderDays(shown);
      dialog.showModal();
      active.focus();
    }

    function moveMonth(date, delta) {
      const result = new Date(date);
      const day = result.getUTCDate();
      result.setUTCDate(1);
      result.setUTCMonth(result.getUTCMonth() + delta);
      const end = new Date(result);
      end.setUTCMonth(end.getUTCMonth() + 1, 0);
      result.setUTCDate(Math.min(day, end.getUTCDate()));
      return result;
    }

    function renderDays(active = shown) {
      month.textContent = monthFormat.format(shown);
      const year = shown.getUTCFullYear();
      previous.disabled = year === 1 && shown.getUTCMonth() === 0;
      next.disabled = year === 9999 && shown.getUTCMonth() === 11;
      const day = new Date(shown);
      day.setUTCDate(1);
      const offset = (day.getUTCDay() - weekStart + 7) % 7;
      const visibleMonth = day.getUTCMonth();
      days.replaceChildren();
      let activeButton;
      while (day.getUTCMonth() === visibleMonth) {
        const key = dateKey(day);
        const choice = el("button", String(day.getUTCDate()), "g2-calendar-day");
        choice.type = "button";
        choice.setAttribute("aria-label", dayFormat.format(day));
        choice.setAttribute("aria-pressed", String(key === order.arrival));
        if (key === dateKey(today)) choice.setAttribute("aria-current", "date");
        choice.tabIndex = key === dateKey(active) ? 0 : -1;
        if (choice.tabIndex === 0) activeButton = choice;
        if (day.getUTCDate() === 1) choice.style.gridColumnStart = String(offset + 1);
        choice.addEventListener("click", () => {
          order.arrival = key;
          value.textContent = prettyDate(key);
          trigger.removeAttribute("aria-invalid");
          error.textContent = "";
          dialog.close();
        });
        choice.addEventListener("keydown", (event) => moveFocus(event, key));
        days.append(choice);
        day.setUTCDate(day.getUTCDate() + 1);
      }
      return activeButton;
    }

    function moveFocus(event, key) {
      const date = readDate(key);
      const offset = (date.getUTCDay() - weekStart + 7) % 7;
      const daysByKey = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -offset, End: 6 - offset };
      let target;
      if (event.key === "PageUp" || event.key === "PageDown") {
        target = moveMonth(date, (event.key === "PageUp" ? -1 : 1) * (event.shiftKey ? 12 : 1));
      } else if (Object.hasOwn(daysByKey, event.key)) {
        date.setUTCDate(date.getUTCDate() + daysByKey[event.key]);
        target = date;
      } else {
        return;
      }
      event.preventDefault();
      if (target.getUTCFullYear() < 1 || target.getUTCFullYear() > 9999) return;
      shown = target;
      renderDays(target).focus();
    }

    value.textContent = order.arrival ? prettyDate(order.arrival) : say("chooseDate");
    field.append(label, trigger, error, dialog);
    return {
      field,
      reportMissing() {
        error.textContent = say("missingDate");
        trigger.setAttribute("aria-invalid", "true");
        trigger.focus();
      },
    };
  }

  function editForm() {
    const form = el("form", "", "g2-shopping-form");
    const reservation = el("fieldset", "", "g2-shopping-card");
    const arrival = arrivalField();
    reservation.append(el("legend", say("reservation")),
      field(order, "bookingName", { maxLength: 120, required: true }),
      arrival.field);
    const products = el("div", "", "g2-shopping-products");
    products.append(el("h2", say("products")), el("p", say("inlineHint"), "g2-shopping-hint"),
      ...view.catalog.map(categoryPanel));
    const review = button("review");
    review.type = "submit";
    const message = el("p", "", "g2-shopping-status");
    message.setAttribute("role", "alert");
    form.addEventListener("invalid", (event) => {
      const panel = event.target.closest("details");
      if (panel) panel.open = true;
    }, true);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!order.arrival) {
        arrival.reportMissing();
        return;
      }
      const selected = selectedItems();
      if (!selected.length) {
        message.textContent = say("empty");
        return;
      }
      switchTo("review");
    });

    form.append(el("p", say("intro"), "g2-shopping-intro"), reservation, products,
      field(order, "notes", { maxLength: 1000, type: "textarea", labelKey: "notesOptional" }), review, message);
    return form;
  }

  function itemText(item, category) {
    const name = item.product === null ? item.name.trim() : local(category.items[item.product]);
    const quantity = new Intl.NumberFormat(view.lang, { maximumSignificantDigits: 16 }).format(Number(item.quantity));
    const unit = units[item.unit][view.lang === "es" ? 0 : 1];
    const description = [item.brand.trim(), item.note.trim()].filter(Boolean).join(" · ");
    return [`${quantity} ${unit} · ${name}`, description].filter(Boolean);
  }

  function summary() {
    const box = el("section", "", "g2-shopping-summary");
    const heading = el("h2", say("summary"));
    heading.tabIndex = -1;
    const date = prettyDate(order.arrival);
    const items = el("div", "", "g2-shopping-summary-items");

    const selected = selectedItems();
    for (const category of view.catalog) {
      const inCategory = selected.filter((item) => item.category === category.id);
      if (!inCategory.length) continue;
      const list = el("ul");
      for (const item of inCategory) {
        const [name, description] = itemText(item, category);
        const row = el("li", name);
        if (description) row.append(el("span", description));
        list.append(row);
      }
      items.append(el("h3", local(category.title)), list);
    }

    const actions = el("div", "", "g2-shopping-actions");
    const send = button("send", sendOrder);
    const edit = button("edit", () => switchTo("edit"), "g2-shopping-link");
    actions.append(send, edit);
    const message = el("p", status ? say(status) : "", "g2-shopping-status");
    message.setAttribute("role", "status");
    box.append(heading, el("p", `${say("bookingName")}: ${order.bookingName.trim()}`),
      el("p", `${say("arrival")}: ${date}`), items);
    if (order.notes.trim()) {
      box.append(el("h3", say("notes")), el("p", order.notes.trim(), "g2-shopping-notes"));
    }
    box.append(actions, message);
    return box;
  }

  function render() {
    const { root } = view;
    root.replaceChildren(step === "review" ? summary() : editForm());
  }

  function switchTo(next) {
    step = next;
    status = "";
    render();
    view.root.querySelector("h2[tabindex], input")?.focus();
  }

  /* Opens a WhatsApp draft, like the other forms in the guide. */
  function sendOrder() {
    const lines = [`${say("bookingName")}: ${order.bookingName.trim()}`, `${say("arrival")}: ${prettyDate(order.arrival)}`];
    const selected = selectedItems();
    for (const category of view.catalog) {
      const inCategory = selected.filter((item) => item.category === category.id);
      if (inCategory.length) lines.push("", `*${local(category.title)}*`, ...inCategory.map((item) => `• ${itemText(item, category).join(" · ")}`));
    }
    if (order.notes.trim()) lines.push("", `${say("notes")}: ${order.notes.trim()}`);
    view.send(say("orderTitle"), lines);
    status = "opened";
    render();
  }

  window.guestbookShopping = {
    mount(root, lang, catalog, send) {
      view = { root, lang, catalog, send };
      render();
    },
  };
})();
