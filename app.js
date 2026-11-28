const KEY = "pharmacy-erp-v1";
let S = JSON.parse(localStorage.getItem(KEY) || "null") || newState();
const today = () => new Date().toISOString().slice(0, 10);
const save = () => localStorage.setItem(KEY, JSON.stringify(S));
const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const money = (n) => Number(n).toFixed(2);
const VIEWS = { dashboard: "Dashboard", products: "Products", receive: "Receive stock", sell: "Sell", history: "Sales history" };
let view = "dashboard", cart = [], msg = "";
function nav() {
  const n = document.getElementById("nav");
  n.innerHTML = "<h1>Pharmacy ERP</h1>" + Object.entries(VIEWS).map(([k, v]) => `<button data-v="${k}" aria-current="${k === view}">${v}</button>`).join("");
  n.onclick = (e) => { const b = e.target.closest("button"); if (b) { view = b.dataset.v; msg = ""; render(); } };
}
const opts = () => S.products.map((p) => `<option value="${p.id}">${esc(p.name)} (${stock(p)} in stock)</option>`).join("");
const V = {
  dashboard() {
    const low = lowStock(S), exp = expiring(S, today(), 90);
    return `<h2>Dashboard</h2><div class="cards">
      <div class="card"><b>${money(salesOn(S, today()))}</b><span>Sales today</span></div>
      <div class="card"><b>${money(stockValue(S))}</b><span>Stock value at cost</span></div>
      <div class="card"><b>${low.length}</b><span>Items at or below reorder level</span></div>
      <div class="card"><b>${exp.length}</b><span>Batches expired or expiring in 90 days</span></div></div>
      <div class="panel"><h3>Reorder</h3>${low.length ? `<table><tr><th>Item</th><th class="n">In stock</th><th class="n">Reorder at</th></tr>${low.map((x) => `<tr><td>${esc(x.name)}</td><td class="n">${x.stock}</td><td class="n">${x.reorder}</td></tr>`).join("")}</table>` : '<div class="empty">Nothing to reorder.</div>'}</div>
      <div class="panel"><h3>Expiry</h3>${exp.length ? `<table><tr><th>Item</th><th>Batch</th><th>Expiry</th><th class="n">Qty</th><th></th></tr>${exp.map((x) => `<tr><td>${esc(x.name)}</td><td>${esc(x.batchNo)}</td><td>${x.expiry}</td><td class="n">${x.qty}</td><td><span class="tag ${x.expired ? "bad" : "warn"}">${x.expired ? "Expired" : "Soon"}</span></td></tr>`).join("")}</table>` : '<div class="empty">No batches near expiry.</div>'}</div>`;
  },
  products() {
    return `<h2>Products</h2><div class="panel"><form id="f-prod" class="row">
      <label>Name<input name="name" required></label><label>SKU<input name="sku"></label>
      <label>Price<input name="price" type="number" step="0.01" min="0" required></label>
      <label>Reorder at<input name="reorder" type="number" min="0" value="10"></label>
      <button class="btn">Add product</button></form><div class="msg">${esc(msg)}</div>
      ${S.products.length ? `<table><tr><th>Name</th><th>SKU</th><th class="n">Price</th><th class="n">In stock</th><th>Batches</th></tr>${S.products.map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.sku)}</td><td class="n">${money(p.price)}</td><td class="n">${stock(p)}</td><td>${p.batches.map((b) => `${esc(b.batchNo)} x${b.qty} (${b.expiry})`).join(", ") || "-"}</td></tr>`).join("")}</table>` : '<div class="empty">No products yet. Add the first one above.</div>'}</div>`;
  },
  receive() {
    return `<h2>Receive stock</h2><div class="panel">${S.products.length ? `<form id="f-recv" class="row">
      <label>Product<select name="pid">${opts()}</select></label><label>Batch no.<input name="batchNo" required></label>
      <label>Expiry<input name="expiry" type="date" required></label><label>Quantity<input name="qty" type="number" min="1" required></label>
      <label>Cost each<input name="cost" type="number" step="0.01" min="0"></label><button class="btn">Receive</button></form>` : '<div class="empty">Add a product first.</div>'}<div class="msg">${esc(msg)}</div></div>`;
  },
  sell() {
    const total = cart.reduce((n, l) => n + l.qty * S.products.find((p) => p.id === l.productId).price, 0);
    return `<h2>Sell</h2><div class="panel">${S.products.length ? `<form id="f-cart" class="row"><label>Product<select name="pid">${opts()}</select></label>
      <label>Quantity<input name="qty" type="number" min="1" value="1"></label><button class="btn ghost">Add to sale</button></form>` : '<div class="empty">Add a product first.</div>'}
      ${cart.length ? `<table><tr><th>Item</th><th class="n">Qty</th><th class="n">Total</th></tr>${cart.map((l) => { const p = S.products.find((x) => x.id === l.productId); return `<tr><td>${esc(p.name)}</td><td class="n">${l.qty}</td><td class="n">${money(l.qty * p.price)}</td></tr>`; }).join("")}
      <tr><td><b>Total</b></td><td></td><td class="n"><b>${money(total)}</b></td></tr></table>
      <div class="row" style="margin-top:12px"><label>Customer (optional)<input id="cust"></label><button class="btn" id="complete">Complete sale</button><button class="btn ghost" id="clear">Clear</button></div>` : ""}
      <div class="msg">${esc(msg)}</div><p class="empty">Stock is taken from the batch that expires first. Expired batches are never sold.</p></div>`;
  },
  history() {
    return `<h2>Sales history</h2><div class="panel">${S.sales.length ? `<table><tr><th>#</th><th>Date</th><th>Customer</th><th>Items</th><th class="n">Total</th></tr>${S.sales.slice().reverse().map((x) => `<tr><td>${x.id}</td><td>${x.date}</td><td>${esc(x.customer || "-")}</td><td>${x.items.map((i) => esc(i.name) + " x" + i.qty).join(", ")}</td><td class="n">${money(x.total)}</td></tr>`).join("")}</table>` : '<div class="empty">No sales yet.</div>'}</div>`;
  },
};
const fd = (f) => Object.fromEntries(new FormData(f));
function render() {
  nav(); document.getElementById("main").innerHTML = V[view]();
  const m = document.getElementById("main"), on = (id, fn) => { const e = m.querySelector(id); if (e) e.onsubmit = (ev) => { ev.preventDefault(); try { fn(fd(ev.target)); msg = ""; save(); } catch (x) { msg = x.message; } render(); }; };
  on("#f-prod", (d) => addProduct(S, d));
  on("#f-recv", (d) => receive(S, +d.pid, d));
  on("#f-cart", (d) => { const id = +d.pid, q = +d.qty, l = cart.find((x) => x.productId === id); if (l) l.qty += q; else cart.push({ productId: id, qty: q }); });
  const c = m.querySelector("#complete"); if (c) c.onclick = () => { try { sell(S, cart, today(), m.querySelector("#cust").value); cart = []; msg = ""; save(); } catch (x) { msg = x.message; } render(); };
  const k = m.querySelector("#clear"); if (k) k.onclick = () => { cart = []; render(); };
}
render();
