(function () {
  // 1. Theme Toggle
  const root = document.documentElement;
  const themeBtn = document.getElementById("theme-toggle");
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme === "dark" || savedTheme === "light") {
    root.setAttribute("data-theme", savedTheme);
  }

  themeBtn.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("theme", next);
  });

  // 2. Copy Email
  const copyBtn = document.getElementById("copy-email-btn");
  const toast = document.getElementById("toast");
  let toastTimer = null;

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2000);
  }

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("mt1252012@iitd.ac.in");
      showToast("Copied mt1252012@iitd.ac.in");
    } catch {
      showToast("Email: mt1252012@iitd.ac.in");
    }
  });

  // 3. Achievement Filters
  const filterBtns = document.querySelectorAll(".filter-btn");
  const achItems = document.querySelectorAll(".ach-item");

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filter = btn.dataset.filter;
      achItems.forEach((item) => {
        const match = filter === "all" || item.dataset.cat === filter;
        item.classList.toggle("hidden", !match);
      });
    });
  });

  // 4. Interactive Price-Time Priority Limit Order Book
  const bidsBody = document.getElementById("lob-bids");
  const asksBody = document.getElementById("lob-asks");
  const lobLog = document.getElementById("lob-log");
  const lobForm = document.getElementById("lob-form");
  const lobReset = document.getElementById("lob-reset");

  let nextOrderId = 1;
  let bids = [];
  let asks = [];

  function seedBook() {
    nextOrderId = 1;
    bids = [
      { id: nextOrderId++, price: 100.0, qty: 40, ts: 1 },
      { id: nextOrderId++, price: 99.5, qty: 65, ts: 2 },
      { id: nextOrderId++, price: 99.0, qty: 110, ts: 3 },
    ];
    asks = [
      { id: nextOrderId++, price: 100.5, qty: 30, ts: 4 },
      { id: nextOrderId++, price: 101.0, qty: 55, ts: 5 },
      { id: nextOrderId++, price: 101.5, qty: 90, ts: 6 },
    ];
    lobLog.textContent = "Book initialized. Best Bid: 100.0 | Best Ask: 100.5 (Spread: 0.5)";
    renderBook();
  }

  function sortBook() {
    bids.sort((a, b) => b.price - a.price || a.ts - b.ts);
    asks.sort((a, b) => a.price - b.price || a.ts - b.ts);
  }

  function aggregateLevels(orders) {
    const levels = new Map();
    for (const o of orders) {
      const prev = levels.get(o.price) || { price: o.price, qty: 0, count: 0 };
      prev.qty += o.qty;
      prev.count += 1;
      levels.set(o.price, prev);
    }
    return Array.from(levels.values()).slice(0, 5);
  }

  function renderBook() {
    sortBook();
    const bidLevels = aggregateLevels(bids);
    const askLevels = aggregateLevels(asks);

    bidsBody.innerHTML = bidLevels.length
      ? bidLevels
          .map(
            (l) =>
              `<tr><td class="price-bid">${l.price.toFixed(1)}</td><td>${l.qty}</td><td>${l.count}</td></tr>`
          )
          .join("")
      : `<tr><td colspan="3">Empty</td></tr>`;

    asksBody.innerHTML = askLevels.length
      ? askLevels
          .map(
            (l) =>
              `<tr><td class="price-ask">${l.price.toFixed(1)}</td><td>${l.qty}</td><td>${l.count}</td></tr>`
          )
          .join("")
      : `<tr><td colspan="3">Empty</td></tr>`;
  }

  function submitOrder(side, price, qty) {
    let remaining = qty;
    const fills = [];
    sortBook();

    if (side === "BUY") {
      while (remaining > 0 && asks.length > 0 && asks[0].price <= price) {
        const bestAsk = asks[0];
        const traded = Math.min(remaining, bestAsk.qty);
        remaining -= traded;
        bestAsk.qty -= traded;
        fills.push(`${traded} @ ${bestAsk.price.toFixed(1)}`);
        if (bestAsk.qty === 0) asks.shift();
      }
      if (remaining > 0) {
        bids.push({ id: nextOrderId++, price, qty: remaining, ts: Date.now() + nextOrderId });
      }
    } else {
      while (remaining > 0 && bids.length > 0 && bids[0].price >= price) {
        const bestBid = bids[0];
        const traded = Math.min(remaining, bestBid.qty);
        remaining -= traded;
        bestBid.qty -= traded;
        fills.push(`${traded} @ ${bestBid.price.toFixed(1)}`);
        if (bestBid.qty === 0) bids.shift();
      }
      if (remaining > 0) {
        asks.push({ id: nextOrderId++, price, qty: remaining, ts: Date.now() + nextOrderId });
      }
    }

    renderBook();

    if (fills.length && remaining > 0) {
      lobLog.textContent = `Partial fill: ${fills.join(", ")} · Resting ${remaining} on ${side} @ ${price.toFixed(1)}`;
    } else if (fills.length) {
      lobLog.textContent = `Filled ${side} ${qty}: ${fills.join(", ")}`;
    } else {
      lobLog.textContent = `Resting ${side} ${qty} @ ${price.toFixed(1)} added to book.`;
    }
  }

  lobForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const side = document.getElementById("lob-side").value;
    const price = parseFloat(document.getElementById("lob-price").value);
    const qty = parseInt(document.getElementById("lob-qty").value, 10);
    if (!Number.isFinite(price) || !Number.isFinite(qty) || qty <= 0) return;
    submitOrder(side, price, qty);
  });

  lobReset.addEventListener("click", seedBook);
  seedBook();
})();
