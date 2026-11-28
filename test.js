const a = require("assert"), c = require("./core");
const s = c.newState(), T = "2026-11-28";
const p = c.addProduct(s, { name: "Paracetamol 500mg", sku: "PAR500", price: 3.5, reorder: 5 });
a.throws(() => c.addProduct(s, { name: "paracetamol 500mg", sku: "par500", price: 1 }), /already exists/);
c.receive(s, p.id, { batchNo: "B2", expiry: "2027-06-01", qty: 10, cost: 2 });
c.receive(s, p.id, { batchNo: "B1", expiry: "2026-12-15", qty: 4, cost: 1.8 });
c.receive(s, p.id, { batchNo: "OLD", expiry: "2026-10-01", qty: 20, cost: 1 });
a.strictEqual(c.stock(p), 34);
// FEFO: sells B1 (4) then B2 (2); expired OLD is never touched
const sale = c.sell(s, [{ productId: p.id, qty: 6 }], T, "Walk-in");
a.strictEqual(sale.total, 21); a.strictEqual(p.batches.find((b) => b.batchNo === "B1"), undefined);
a.strictEqual(p.batches.find((b) => b.batchNo === "B2").qty, 8);
a.strictEqual(p.batches.find((b) => b.batchNo === "OLD").qty, 20);
// short stock changes nothing (only 8 unexpired left)
a.throws(() => c.sell(s, [{ productId: p.id, qty: 9 }], T), /Not enough unexpired/);
a.strictEqual(c.stock(p), 28);
// multi-line sale is all-or-nothing
const q = c.addProduct(s, { name: "Ibuprofen", price: 5 });
c.receive(s, q.id, { batchNo: "X", expiry: "2027-01-01", qty: 1, cost: 2 });
a.throws(() => c.sell(s, [{ productId: p.id, qty: 1 }, { productId: q.id, qty: 2 }], T));
a.strictEqual(p.batches.find((b) => b.batchNo === "B2").qty, 8);
// reports
a.deepStrictEqual(c.lowStock(s).map((x) => x.name), ["Ibuprofen"]);
const e = c.expiring(s, T, 90); a.strictEqual(e[0].batchNo, "OLD"); a.strictEqual(e[0].expired, true);
a.strictEqual(c.salesOn(s, T), 21);
a.strictEqual(c.stockValue(s), 8 * 2 + 20 * 1 + 1 * 2);
a.throws(() => c.receive(s, p.id, { qty: 1, expiry: "" }), /Expiry/);
console.log("ok");
