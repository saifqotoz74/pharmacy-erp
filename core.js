// Pharmacy stock and sales logic. Dates are ISO strings (YYYY-MM-DD). Money in cents-safe numbers (2 decimals).
const r2 = (x) => Math.round(x * 100) / 100;
function newState() { return { products: [], sales: [], purchases: [], seq: 1 }; }
function addProduct(s, { name, sku, price, reorder = 10 }) {
  if (!name || !String(name).trim()) throw new Error("Name is required");
  if (!(Number(price) >= 0)) throw new Error("Price must be a number");
  const key = String(sku || name).trim().toLowerCase();
  if (s.products.some((p) => p.key === key)) throw new Error("Product already exists: " + name);
  const p = { id: s.seq++, key, name: String(name).trim(), sku: sku || "", price: r2(Number(price)), reorder: Number(reorder), batches: [] };
  s.products.push(p); return p;
}
function receive(s, productId, { batchNo, expiry, qty, cost }) {
  const p = s.products.find((x) => x.id === productId); if (!p) throw new Error("Unknown product");
  if (!(Number(qty) > 0)) throw new Error("Quantity must be above zero");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry || "")) throw new Error("Expiry date is required");
  const b = p.batches.find((x) => x.batchNo === batchNo && x.expiry === expiry);
  if (b) b.qty += Number(qty); else p.batches.push({ batchNo: batchNo || "-", expiry, qty: Number(qty), cost: r2(Number(cost) || 0) });
  s.purchases.push({ productId, batchNo, expiry, qty: Number(qty), cost: r2(Number(cost) || 0) });
}
const stock = (p) => p.batches.reduce((n, b) => n + b.qty, 0);
// Sell using first-expiry-first-out. Expired batches are never sold. Throws and changes nothing if stock is short.
function sell(s, lines, today, customer = "") {
  const plan = [];
  for (const { productId, qty } of lines) {
    const p = s.products.find((x) => x.id === productId); if (!p) throw new Error("Unknown product");
    let need = Number(qty); if (!(need > 0)) throw new Error("Quantity must be above zero");
    const usable = p.batches.filter((b) => b.expiry >= today && b.qty > 0).sort((a, b) => a.expiry.localeCompare(b.expiry));
    const take = [];
    for (const b of usable) { if (need <= 0) break; const t = Math.min(b.qty, need); take.push({ b, t }); need -= t; }
    if (need > 0) throw new Error("Not enough unexpired stock for " + p.name);
    plan.push({ p, take, qty: Number(qty) });
  }
  const items = [];
  for (const { p, take, qty } of plan) {
    take.forEach(({ b, t }) => { b.qty -= t; });
    p.batches = p.batches.filter((b) => b.qty > 0);
    items.push({ productId: p.id, name: p.name, qty, price: p.price, total: r2(qty * p.price) });
  }
  const sale = { id: s.sales.length + 1, date: today, customer, items, total: r2(items.reduce((n, i) => n + i.total, 0)) };
  s.sales.push(sale); return sale;
}
const lowStock = (s) => s.products.filter((p) => stock(p) <= p.reorder).map((p) => ({ name: p.name, stock: stock(p), reorder: p.reorder }));
function expiring(s, today, days = 90) {
  const lim = new Date(Date.parse(today) + days * 864e5).toISOString().slice(0, 10), out = [];
  s.products.forEach((p) => p.batches.forEach((b) => { if (b.expiry <= lim) out.push({ name: p.name, batchNo: b.batchNo, expiry: b.expiry, qty: b.qty, expired: b.expiry < today }); }));
  return out.sort((a, b) => a.expiry.localeCompare(b.expiry));
}
const stockValue = (s) => r2(s.products.reduce((n, p) => n + p.batches.reduce((m, b) => m + b.qty * b.cost, 0), 0));
const salesOn = (s, day) => r2(s.sales.filter((x) => x.date === day).reduce((n, x) => n + x.total, 0));
if (typeof module !== "undefined") module.exports = { newState, addProduct, receive, sell, stock, lowStock, expiring, stockValue, salesOn };
