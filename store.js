(function () {
  const KEY = "saffron-stone-data-v1";
  const seed = {
    menu: [
      { id: "dish-1", name: "Whipped ricotta & honey", description: "Grilled sourdough, garden herbs, a little chilli.", category: "Small Plates", price: 14, image: "photo-1485963631004-f2f00b1d6606", tag: "A HOUSE FAVOURITE" },
      { id: "dish-2", name: "Golden hour carrots", description: "Charred carrots, labneh, pistachio crunch.", category: "Small Plates", price: 16, image: "photo-1512621776951-a57141f2eefd", tag: "SEASONAL" },
      { id: "dish-3", name: "Sunday roast chicken", description: "Lemon pan jus, crispy potatoes, soft herbs.", category: "Mains", price: 29, image: "photo-1532550907401-a500c9a57435", tag: "THE COMFORT ONE" },
      { id: "dish-4", name: "Wild mushroom pappardelle", description: "Hand-cut pasta, forest mushrooms, parmesan.", category: "Mains", price: 26, image: "photo-1473093295043-cdd812d0e601", tag: "MADE IN-HOUSE" },
      { id: "dish-5", name: "Olive oil cake", description: "Citrus cream, market berries, flaky salt.", category: "Desserts", price: 12, image: "photo-1578985545062-69928b1d9587", tag: "SAVE A LITTLE ROOM" },
      { id: "dish-6", name: "The garden spritz", description: "Elderflower, sparkling wine, a garden's worth of herbs.", category: "Drinks", price: 13, image: "photo-1514362545857-3bc16c4c7d1b", tag: "SIP SLOWLY" }
    ],
    orders: [],
    reservations: []
  };
  function read() {
    const raw = localStorage.getItem(KEY);
    if (!raw) {
      localStorage.setItem(KEY, JSON.stringify(seed));
      return JSON.parse(JSON.stringify(seed));
    }
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.menu) || !Array.isArray(data.orders) || !Array.isArray(data.reservations)) {
      throw new Error("Restaurant data is invalid. Clear the saffron-stone-data-v1 browser storage key to restore the demo data.");
    }
    return data;
  }
  function write(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent("restaurant-data-changed"));
  }
  function money(amount) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(amount) || 0);
  }
  window.RestaurantStore = { read, write, money };
}());
