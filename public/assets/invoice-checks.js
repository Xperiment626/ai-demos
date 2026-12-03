// JavaScript port of invoice-extractor's validation layer (schema + checks.py), so the demo can
// run the same checks in the browser. Kept deliberately close to the Python version.

const cents = (x) => Math.round((Number(x) + Number.EPSILON) * 100); // money as integer cents
const fmt = (c) => (c / 100).toFixed(2);

export function schemaIssues(inv) {
  const out = [];
  const need = ["vendor_name", "invoice_number", "issue_date", "currency", "line_items", "subtotal", "tax", "total"];
  for (const k of need) if (inv[k] === undefined || inv[k] === null || inv[k] === "") out.push(`[schema] ${k}: field required`);
  const allowed = new Set([...need, "vendor_tax_id", "due_date"]);
  for (const k of Object.keys(inv)) if (!allowed.has(k)) out.push(`[schema] ${k}: extra field not permitted`);
  const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z"));
  if (inv.issue_date && !isDate(inv.issue_date)) out.push("[schema] issue_date: input should be a valid date (YYYY-MM-DD)");
  if (inv.due_date && !isDate(inv.due_date)) out.push("[schema] due_date: input should be a valid date (YYYY-MM-DD)");
  if (inv.currency && !/^[A-Z]{3}$/.test(inv.currency)) out.push("[schema] currency: should match ^[A-Z]{3}$");
  for (const k of ["subtotal", "tax", "total"]) if (inv[k] !== undefined && typeof inv[k] !== "number") out.push(`[schema] ${k}: input should be a number`);
  if (inv.line_items && !Array.isArray(inv.line_items)) out.push("[schema] line_items: input should be a list");
  (Array.isArray(inv.line_items) ? inv.line_items : []).forEach((li, i) => {
    for (const k of ["description", "quantity", "unit_price", "amount"]) {
      if (li[k] === undefined) out.push(`[schema] line_items.${i}.${k}: field required`);
      else if (k !== "description" && typeof li[k] !== "number") out.push(`[schema] line_items.${i}.${k}: input should be a number`);
    }
  });
  return out;
}

export function arithmeticIssues(inv) {
  const out = [];
  inv.line_items.forEach((li, i) => {
    const expected = cents(li.quantity * li.unit_price);
    if (Math.abs(expected - cents(li.amount)) > 1)
      out.push(`[line_math] line ${i + 1}: ${li.quantity} x ${li.unit_price} = ${fmt(expected)}, but amount is ${fmt(cents(li.amount))}`);
  });
  if (inv.line_items.length) {
    const sum = inv.line_items.reduce((s, li) => s + cents(li.amount), 0);
    if (Math.abs(sum - cents(inv.subtotal)) > 1) out.push(`[subtotal_math] line amounts add up to ${fmt(sum)}, subtotal is ${fmt(cents(inv.subtotal))}`);
  }
  const expTotal = cents(inv.subtotal) + cents(inv.tax);
  if (Math.abs(expTotal - cents(inv.total)) > 1) out.push(`[total_math] subtotal + tax = ${fmt(expTotal)}, total is ${fmt(cents(inv.total))}`);
  if (inv.due_date && inv.issue_date && inv.due_date < inv.issue_date) out.push(`[dates] due date ${inv.due_date} is before issue date ${inv.issue_date}`);
  return out;
}

const alnum = (s) => String(s).toLowerCase().replace(/[^0-9a-z]/g, "");
const ocr = (s) => s.replace(/[Oo]/g, "0").replace(/[lI]/g, "1");

export function numbersIn(text) {
  const found = new Set();
  for (const raw of text.match(/-?\d[\d.,\s]*\d|-?\d/g) || []) {
    const token = raw.replace(/\s/g, "");
    for (const [dec, thou] of [[".", ","], [",", "."]]) {
      let c = token.split(thou).join("");
      c = c.split(dec).join(".");
      if ((c.match(/\./g) || []).length > 1) continue;
      const n = Number(c);
      if (!isNaN(n)) found.add(cents(n));
    }
  }
  return found;
}

export function groundingIssues(inv, text) {
  const out = [];
  const t = alnum(text), to = alnum(ocr(text));
  if (!t.includes(alnum(inv.invoice_number)) && !to.includes(alnum(ocr(String(inv.invoice_number)))))
    out.push(`[not_in_document] invoice number '${inv.invoice_number}' does not appear in the document`);
  if (inv.vendor_tax_id && !t.includes(alnum(inv.vendor_tax_id)) && !to.includes(alnum(ocr(String(inv.vendor_tax_id)))))
    out.push(`[not_in_document] tax id '${inv.vendor_tax_id}' does not appear in the document`);
  const amounts = new Set([...numbersIn(text), ...numbersIn(ocr(text))]);
  if (!amounts.has(cents(inv.total))) out.push(`[not_in_document] total ${fmt(cents(inv.total))} does not appear in the document`);
  return out;
}

export function checkAll(inv, text) {
  const schema = schemaIssues(inv);
  if (schema.length) return { stage: "schema", issues: schema };
  return { stage: "checks", issues: [...arithmeticIssues(inv), ...groundingIssues(inv, text)] };
}
