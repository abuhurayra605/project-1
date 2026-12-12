(function () {
  const store = window.RestaurantStore;
  const menuGrid = document.getElementById("menu-grid");
  const cart = [];
  let activeCategory = "All";
  let toastTimer;
  const toast = (message) => {
    const node = document.getElementById("toast");
    node.textContent = message;
    node.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("visible"), 2800);
  };
  const safe = (value) => String(value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));

  function renderMenu() {
    const items = store.read().menu.filter((item) => activeCategory === "All" || item.category === activeCategory);
    menuGrid.innerHTML = items.length ? items.map((item, index) => `
      <article class="dish-card" style="--card-delay:${index * 70}ms">
        <div class="dish-image"><img src="https://images.unsplash.com/${safe(item.image)}?auto=format&amp;fit=crop&amp;w=700&amp;q=80" alt="${safe(item.name)}" loading="lazy"><span class="dish-tag">${safe(item.tag || item.category)}</span><button class="add-dish" data-add="${safe(item.id)}" aria-label="Add ${safe(item.name)} to basket">+</button></div>
        <div class="dish-meta"><div><h3>${safe(item.name)}</h3><p>${safe(item.description)}</p></div><b>${store.money(item.price)}</b></div>
      </article>`).join("") : `<p class="empty-menu">More delicious things are on their way. Check back soon.</p>`;
  }
  function renderCart() {
    const contents = document.getElementById("cart-items");
    const count = cart.reduce((total, item) => total + item.quantity, 0);
    document.querySelectorAll(".cart-count").forEach((el) => { el.textContent = count; });
    document.getElementById("cart-total").textContent = store.money(cart.reduce((total, item) => total + item.price * item.quantity, 0));
    contents.innerHTML = cart.length ? cart.map((item) => `<div class="cart-line"><div><b>${safe(item.name)}</b><span>${store.money(item.price)} each</span></div><div class="quantity-control"><button data-quantity="${safe(item.id)}" data-change="-1" aria-label="Remove one ${safe(item.name)}">−</button><span>${item.quantity}</span><button data-quantity="${safe(item.id)}" data-change="1" aria-label="Add one ${safe(item.name)}">+</button></div></div>`).join("") : `<div class="cart-empty"><span>✳</span><p>Your basket's looking a little lonely.</p><small>Good things are waiting on the menu.</small></div>`;
    document.getElementById("cart-checkout").hidden = !cart.length;
  }
  function showCart(open) {
    const drawer = document.getElementById("cart-drawer");
    drawer.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", String(!open));
    document.getElementById("cart-backdrop").hidden = !open;
    document.body.classList.toggle("drawer-open", open);
    if (open) document.querySelector("[data-close-cart]").focus();
  }
  document.addEventListener("click", (event) => {
    const filter = event.target.closest("[data-category]");
    if (filter) {
      activeCategory = filter.dataset.category;
      document.querySelectorAll(".category-button").forEach((button) => button.classList.toggle("active", button === filter));
      renderMenu();
    }
    const add = event.target.closest("[data-add]");
    if (add) {
      const dish = store.read().menu.find((item) => item.id === add.dataset.add);
      if (!dish) return;
      const existing = cart.find((item) => item.id === dish.id);
      if (existing) existing.quantity += 1;
      else cart.push({ id: dish.id, name: dish.name, price: Number(dish.price), quantity: 1 });
      renderCart();
      toast(`${dish.name} added to your basket`);
    }
    const quantity = event.target.closest("[data-quantity]");
    if (quantity) {
      const item = cart.find((entry) => entry.id === quantity.dataset.quantity);
      if (item) item.quantity += Number(quantity.dataset.change);
      const index = cart.findIndex((entry) => entry.quantity <= 0);
      if (index !== -1) cart.splice(index, 1);
      renderCart();
    }
  });
  document.querySelectorAll("[data-open-cart]").forEach((button) => button.addEventListener("click", () => { renderCart(); showCart(true); }));
  document.querySelector("[data-close-cart]").addEventListener("click", () => showCart(false));
  document.getElementById("cart-backdrop").addEventListener("click", () => showCart(false));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") showCart(false); });
  document.getElementById("checkout-form").addEventListener("submit", (event) => {
    event.preventDefault();
    if (!cart.length) return;
    const data = new FormData(event.currentTarget);
    const state = store.read();
    state.orders.unshift({
      id: `ORD-${Date.now().toString().slice(-7)}`,
      name: String(data.get("name")).trim(),
      phone: String(data.get("phone")).trim(),
      items: cart.map((item) => ({ ...item })),
      total: cart.reduce((total, item) => total + item.price * item.quantity, 0),
      status: "New",
      createdAt: new Date().toISOString()
    });
    store.write(state);
    cart.length = 0;
    renderCart();
    event.currentTarget.reset();
    showCart(false);
    toast("Order received! Our team will call to confirm.");
  });
  document.getElementById("reservation-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const state = store.read();
    state.reservations.unshift({
      id: `RES-${Date.now().toString().slice(-7)}`,
      name: String(data.get("name")).trim(),
      date: String(data.get("date")),
      time: String(data.get("time")),
      email: String(data.get("email")).trim(),
      guests: String(data.get("guests")),
      status: "New",
      createdAt: new Date().toISOString()
    });
    store.write(state);
    event.currentTarget.reset();
    toast("Lovely! Your table request is with our team.");
  });
  const dateInput = document.querySelector('#reservation-form input[name="date"]');
  const now = new Date();
  dateInput.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  document.getElementById("current-year").textContent = String(now.getFullYear());
  document.querySelector(".menu-toggle").addEventListener("click", (event) => {
    const expanded = event.currentTarget.getAttribute("aria-expanded") === "true";
    event.currentTarget.setAttribute("aria-expanded", String(!expanded));
    document.querySelector(".main-nav").classList.toggle("nav-open", !expanded);
  });
  document.querySelectorAll(".main-nav a").forEach((link) => link.addEventListener("click", () => {
    document.querySelector(".main-nav").classList.remove("nav-open");
    document.querySelector(".menu-toggle").setAttribute("aria-expanded", "false");
  }));
  window.addEventListener("storage", (event) => {
    if (event.key === "saffron-stone-data-v1") renderMenu();
  });
  renderMenu();
  renderCart();
}());
