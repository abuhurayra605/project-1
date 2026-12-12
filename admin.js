(function () {
  const store = window.RestaurantStore;
  let toastTimer;
  const safe = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const dateTime = (value) => value ? new Date(value).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—";
  const dateOnly = (value) => value ? new Date(`${value}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "—";
  function notify(message) {
    const node = document.getElementById("admin-toast");
    node.textContent = message;
    node.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("visible"), 2500);
  }
  function render() {
    const state = store.read();
    const newOrders = state.orders.filter((order) => order.status === "New");
    const newReservations = state.reservations.filter((item) => item.status === "New");
    document.getElementById("stat-orders").textContent = newOrders.length;
    document.getElementById("stat-reservations").textContent = newReservations.length;
    document.getElementById("stat-menu").textContent = state.menu.length;
    document.getElementById("stat-revenue").textContent = store.money(state.orders.reduce((sum, order) => sum + Number(order.total || 0), 0));
    document.getElementById("orders-badge").textContent = newOrders.length;
    document.getElementById("reservations-badge").textContent = newReservations.length;
    document.getElementById("menu-badge").textContent = state.menu.length;
    document.getElementById("orders-table").innerHTML = state.orders.length ? state.orders.map((order) => `<tr><td>${safe(order.id)}</td><td><b>${safe(order.name)}</b><small>${safe(order.phone)}</small></td><td>${order.items.map((item) => `${safe(item.quantity)}× ${safe(item.name)}`).join("<br>")}</td><td><b>${store.money(order.total)}</b></td><td><select class="status-select" data-status="order" data-id="${safe(order.id)}" aria-label="Order status">${["New", "Preparing", "Ready", "Completed", "Cancelled"].map((status) => `<option${status === order.status ? " selected" : ""}>${status}</option>`).join("")}</select></td><td>${dateTime(order.createdAt)}</td></tr>`).join("") : `<tr><td class="empty-row" colspan="6">No orders just yet. Your next great meal is right around the corner.</td></tr>`;
    document.getElementById("reservations-table").innerHTML = state.reservations.length ? state.reservations.map((item) => `<tr><td><b>${safe(item.name)}</b></td><td>${dateOnly(item.date)}<small>${safe(item.time)}</small></td><td>${safe(item.guests)}</td><td>${safe(item.email)}</td><td><select class="status-select" data-status="reservation" data-id="${safe(item.id)}" aria-label="Reservation status">${["New", "Confirmed", "Seated", "Cancelled"].map((status) => `<option${status === item.status ? " selected" : ""}>${status}</option>`).join("")}</select></td><td>${dateTime(item.createdAt)}</td></tr>`).join("") : `<tr><td class="empty-row" colspan="6">No table requests yet. We'll save them a lovely seat.</td></tr>`;
    document.getElementById("menu-admin-grid").innerHTML = state.menu.length ? state.menu.map((item) => `<article class="menu-admin-card"><img src="https://images.unsplash.com/${safe(item.image)}?auto=format&amp;fit=crop&amp;w=180&amp;h=180&amp;q=70" alt="" loading="lazy"><div class="menu-admin-info"><h3>${safe(item.name)}</h3><p>${safe(item.category)} · ${safe(item.tag || "On the menu")}</p><div class="menu-admin-meta"><span>${store.money(item.price)}</span></div><div class="menu-admin-actions"><button data-edit="${safe(item.id)}">EDIT</button><button data-delete="${safe(item.id)}">REMOVE</button></div></div></article>`).join("") : `<p class="empty-row">Your menu is waiting for its first delicious addition.</p>`;
  }
  document.querySelectorAll(".admin-tab").forEach((tab) => tab.addEventListener("click", () => {
    document.querySelectorAll(".admin-tab").forEach((item) => item.classList.toggle("active", item === tab));
    document.querySelectorAll(".admin-panel").forEach((panel) => panel.classList.toggle("active", panel.id === `panel-${tab.dataset.tab}`));
  }));
  document.querySelectorAll("[data-refresh]").forEach((button) => button.addEventListener("click", render));
  document.addEventListener("change", (event) => {
    const select = event.target.closest("[data-status]");
    if (!select) return;
    const state = store.read();
    const collection = select.dataset.status === "order" ? state.orders : state.reservations;
    const record = collection.find((item) => item.id === select.dataset.id);
    if (!record) return;
    record.status = select.value;
    store.write(state);
    notify("Status updated.");
    render();
  });
  const dialog = document.getElementById("dish-dialog");
  const form = document.getElementById("dish-form");
  form.elements.price.addEventListener("input", () => form.elements.price.setCustomValidity(""));
  document.getElementById("add-menu-button").addEventListener("click", () => {
    form.reset();
    form.elements.id.value = "";
    document.getElementById("dish-dialog-title").textContent = "Add a dish";
    dialog.showModal();
  });
  document.querySelector("[data-close-dialog]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
  document.getElementById("menu-admin-grid").addEventListener("click", (event) => {
    const edit = event.target.closest("[data-edit]");
    const remove = event.target.closest("[data-delete]");
    if (edit) {
      const item = store.read().menu.find((dish) => dish.id === edit.dataset.edit);
      if (!item) return;
      Object.entries(item).forEach(([key, value]) => { if (form.elements[key]) form.elements[key].value = value; });
      document.getElementById("dish-dialog-title").textContent = "Edit this dish";
      dialog.showModal();
    } else if (remove) {
      const state = store.read();
      const item = state.menu.find((dish) => dish.id === remove.dataset.delete);
      if (!item || !window.confirm(`Remove "${item.name}" from the menu?`)) return;
      state.menu = state.menu.filter((dish) => dish.id !== item.id);
      store.write(state);
      render();
      notify("Dish removed from the menu.");
    }
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const price = Number(values.get("price"));
    if (!Number.isFinite(price) || price <= 0) {
      form.elements.price.setCustomValidity("Enter a price greater than zero.");
      form.elements.price.reportValidity();
      return;
    }
    form.elements.price.setCustomValidity("");
    const state = store.read();
    const id = String(values.get("id"));
    const item = {
      id: id || `dish-${Date.now()}`,
      name: String(values.get("name")).trim(),
      description: String(values.get("description")).trim(),
      category: String(values.get("category")),
      price,
      image: String(values.get("image")).trim(),
      tag: String(values.get("tag")).trim() || String(values.get("category")).toUpperCase()
    };
    const index = state.menu.findIndex((dish) => dish.id === id);
    if (index === -1) state.menu.push(item);
    else state.menu[index] = item;
    store.write(state);
    dialog.close();
    render();
    notify(index === -1 ? "A delicious new dish is on the menu." : "Dish updated.");
  });
  document.getElementById("today-label").textContent = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }).toUpperCase();
  window.addEventListener("storage", (event) => { if (event.key === "saffron-stone-data-v1") render(); });
  render();
}());
