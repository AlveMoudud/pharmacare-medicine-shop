import {
  db,
  role,
  date,
  check,
  find,
  audit,
  free,
  adjust,
  round,
  products,
  link,
} from "./ledger";
export const rights = {
  Owner: "*",
  Admin: "*",
  Shopkeeper:
    "catalog pos inventory batches orders suppliers purchases customers",
  Pharmacist: "scripts batches pos orders",
  Cashier: "pos",
  Accountant: "accounts reports suppliers purchases",
  Courier: "delivery",
};
export const allowed = (id) =>
  id === "alerts" ||
  rights[role.value] === "*" ||
  (db.permissions[role.value] ?? rights[role.value]?.split(" ")).includes(id);
export const due = (p) => round((p.received - p.returned) * p.cost - p.paid);
export function purchase(form) {
  check(
    db.suppliers.some((s) => s.id === form.supplier && s.active) &&
      find(form.pid) &&
      form.qty > 0 &&
      Number.isInteger(form.qty) &&
      form.cost > 0,
    "Choose active supplier, product and positive quantity and price",
  );
  db.purchases.unshift({
    ...form,
    id: ++db.seq,
    day: date(),
    received: 0,
    returned: 0,
    paid: 0,
    receipts: [],
    payments: [],
  });
  audit("Purchase order", find(form.pid).name + " × " + form.qty);
}
export function deliver(p, id, qty, expiry) {
  check(
    p.approved &&
      id.trim() &&
      !db.batches.some((b) => b.id === id) &&
      expiry > date() &&
      Number.isInteger(qty) &&
      qty > 0 &&
      p.received + qty <= p.qty,
    "Check approval, remaining units, expiry and unique lot number",
  );
  db.batches.push({
    pid: p.pid,
    id,
    qty,
    held: 0,
    cost: p.cost,
    expiry,
    po: p.id,
  });
  p.received += qty;
  p.receipts.push({ day: date(), id, qty });
  audit("Received PO #" + p.id, id + " +" + qty);
}
export function returnLot(p, b, n) {
  check(
    n > 0 &&
      Number.isInteger(n) &&
      n <= b.qty - b.held &&
      b.po === p.id &&
      n <= p.receipts.find((r) => r.id === b.id).qty - (b.returned || 0),
    "Invalid return quantity",
  );
  adjust(b, -n, "Return to supplier #" + p.id);
  p.returned += n;
  b.returned = (b.returned || 0) + n;
}
export function settle(p, n) {
  check(n > 0 && round(n) <= due(p), "Amount exceeds balance");
  p.paid = round(p.paid + n);
  p.payments.push({ day: date(), amount: n });
  audit("Supplier payment #" + p.id, String(n));
}
export function refund(o, reason) {
  check(
    o.paid && !o.refunded && reason?.trim(),
    "Select a paid sale and record a reason",
  );
  o.refunded = date();
  o.reason = reason;
  for (const a of o.alloc) {
    const src = db.batches.find((b) => b.id === a.batch);
    db.batches.push({
      ...src,
      id: "RET-" + ++db.seq,
      po: null,
      source: src.id,
      blocked: true,
      held: 0,
      qty: a.n,
    });
  }
  audit("Full refund #" + o.id, reason + " · returned units quarantined");
}
export function saveRow(key, row) {
  check(row.name?.trim(), "Enter a name");
  if (row.id)
    Object.assign(
      db[key].find((r) => r.id === row.id),
      row,
    );
  else db[key].unshift({ ...row, id: ++db.seq, day: date() });
  audit(key, row.name);
}
export function importRows(rows) {
  const codes = new Set(
    products.flatMap((p) => [p.sku, p.barcode].filter(Boolean)),
  );
  const incoming = rows.map((r, i) => {
    const sku = String(r.sku || "").trim(),
      price = Number(r.price);
    check(
      sku &&
        r.name &&
        r.brand &&
        r.type &&
        Number.isFinite(price) &&
        price > 0 &&
        !codes.has(sku),
      "Check row " +
        (i + 2) +
        ": name, brand, type, unique SKU and positive price required",
    );
    codes.add(sku);
    const p = {
      id: products.length + i + 1,
      sku,
      price,
      name: String(r.name),
      brand: String(r.brand),
      type: String(r.type),
      unit: String(r.unit || "unit"),
      rx: true,
      online: false,
      active: false,
      pack: 1,
      min: 10,
      group: 0,
    };
    link(p);
    return p;
  });
  check(incoming.length, "Empty sheet");
  products.push(...incoming);
  audit("Imported for review", incoming.length + " archived products");
}
export async function readFile(file) {
  if (!file) return;
  check(file.size < 2000000, "Choose a sheet below 2 MB");
  if (file.name.toLowerCase().endsWith(".csv")) {
    const { default: csv } = await import("papaparse");
    const parsed = csv.parse(await file.text(), {
      header: true,
      skipEmptyLines: true,
    });
    check(!parsed.errors.length, "Check CSV formatting");
    return importRows(parsed.data);
  }
  const { default: Excel } = await import("exceljs");
  const book = new Excel.Workbook();
  await book.xlsx.load(await file.arrayBuffer());
  const sheet = book.worksheets[0],
    rows = [];
  sheet.eachRow((row, i) => {
    if (i > 1) {
      const data = {};
      sheet
        .getRow(1)
        .eachCell(
          (cell, c) => (data[cell.text.toLowerCase()] = row.getCell(c).text),
        );
      rows.push(data);
    }
  });
  importRows(rows);
}
export async function exportFile(name, rows, csv = false) {
  if (!rows.length) return;
  let content;
  if (csv) {
    const { default: Papa } = await import("papaparse");
    content = "\uFEFF" + Papa.unparse(rows, { escapeFormulae: true });
  } else {
    const { default: Excel } = await import("exceljs");
    const book = new Excel.Workbook(),
      sheet = book.addWorksheet("PharmaCare");
    sheet.columns = Object.keys(rows[0]).map((key) => ({
      header: key,
      key,
      width: 22,
    }));
    sheet.addRows(rows);
    sheet.getRow(1).font = { bold: true };
    content = await book.xlsx.writeBuffer();
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content]));
  a.download = name + (csv ? ".csv" : ".xlsx");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
