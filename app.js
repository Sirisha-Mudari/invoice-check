"use strict";
const APPROVED_VENDOR_MASTER = Object.freeze({
  "Metro Roadworks Ltd.": "****4821",
  "CityTech Streetlights": "****7740",
  "Office Supplies Co.": "****2195",
  "GreenParks Landscaping": "****6012"
});
const STORAGE_KEYS = Object.freeze({
  activeInvoices: "invoiceCheck.activeInvoices",
  archivedInvoices: "invoiceCheck.archivedInvoices",
  duplicateHistory: "invoiceCheck.duplicateHistory"
});
const fallbackStorageData = new Map();
const fallbackStorage = {
  getItem(key) {
    return fallbackStorageData.has(key) ? fallbackStorageData.get(key) : null;
  },
  setItem(key, value) {
    fallbackStorageData.set(key, String(value));
  }
};
function getSampleInvoices() {
  const cleanInvoice = {
    id: "sample-inv-2026-0412",
    receivedAt: "2026-12-18T09:00:00.000Z",
    vendor: "Metro Roadworks Ltd.",
    invoiceNumber: "INV-2026-0412",
    invoiceDate: "2026-12-18",
    dueDate: "2027-01-17",
    poNumber: "PO-8841",
    bankAccount: "****4821",
    lineItems: [
      { description: "Asphalt patching, Civic Plaza", quantity: 12, unitPrice: 185, lineTotal: 2220 },
      { description: "Traffic control crew, 2 shifts", quantity: 2, unitPrice: 640, lineTotal: 1280 }
    ],
    subtotal: 3500,
    tax: 280,
    total: 3780,
    fileName: "metro-roadworks-INV-2026-0412.pdf",
    fileHash: "sample-sha256-metro-roadworks-0412",
    status: "AI Checked — Safe",
    flagReason: ""
  };
  const invoices = [
    cleanInvoice,
    {
      ...cleanInvoice,
      id: "sample-inv-2026-0412-reupload",
      receivedAt: "2026-12-18T09:01:00.000Z",
      fileName: "metro-roadworks-INV-2026-0412-reupload.pdf",
      lineItems: cleanInvoice.lineItems.map(item => ({ ...item }))
    },
    {
      ...cleanInvoice,
      id: "sample-inv-2026-0412-r",
      receivedAt: "2026-12-18T09:02:00.000Z",
      invoiceNumber: "INV-2026-0412-R",
      invoiceDate: "2026-12-16",
      bankAccount: "****9033",
      fileName: "metro-roadworks-INV-2026-0412-R.pdf",
      fileHash: "sample-sha256-metro-roadworks-0412-r",
      status: "Needs Human Look",
      flagReason: "Near duplicate; bank account changed",
      lineItems: cleanInvoice.lineItems.map(item => ({ ...item }))
    },
    {
      id: "sample-citytech-math-error",
      receivedAt: "2026-12-17T14:15:00.000Z",
      vendor: "CityTech Streetlights",
      invoiceNumber: "CTS-2026-8820",
      invoiceDate: "2026-12-17",
      dueDate: "2027-01-16",
      poNumber: "PO-9102",
      bankAccount: "****7740",
      lineItems: [
        { description: "LED streetlight fixtures", quantity: 10, unitPrice: 150, lineTotal: 1500 },
        { description: "Installation and testing", quantity: 5, unitPrice: 100, lineTotal: 500 }
      ],
      subtotal: 2000,
      tax: 160,
      total: 2260,
      fileName: "citytech-CTS-2026-8820.pdf",
      fileHash: "sample-sha256-citytech-8820",
      status: "Needs Human Look",
      flagReason: "Printed total does not match line items"
    },
    {
      id: "sample-office-supplies-missing-po",
      receivedAt: "2026-12-16T11:30:00.000Z",
      vendor: "Office Supplies Co.",
      invoiceNumber: "OSC-2026-2317",
      invoiceDate: "2027-01-05",
      dueDate: "2027-02-04",
      poNumber: "",
      bankAccount: "****2195",
      lineItems: [
        { description: "Recycled paper, case", quantity: 20, unitPrice: 24, lineTotal: 480 },
        { description: "Desk organizers", quantity: 8, unitPrice: 15, lineTotal: 120 }
      ],
      subtotal: 600,
      tax: 48,
      total: 648,
      fileName: "office-supplies-OSC-2026-2317.pdf",
      fileHash: "sample-sha256-office-supplies-2317",
      status: "Needs Human Look",
      flagReason: "Purchase order missing; invoice date is in the future"
    },
    {
      id: "sample-blurry-incomplete-scan",
      receivedAt: "2026-12-15T08:20:00.000Z",
      vendor: "Unknown vendor (scan unclear)",
      invoiceNumber: "",
      invoiceDate: "2026-12-19",
      dueDate: "",
      poNumber: "PO-9176",
      bankAccount: "",
      lineItems: [
        { description: "Scanned line item — unreadable", quantity: 1, unitPrice: 0, lineTotal: 0 }
      ],
      subtotal: null,
      tax: null,
      total: null,
      fileName: "blurry-incomplete-scan.jpg",
      fileHash: "sample-sha256-blurry-scan",
      status: "Needs Human Look",
      flagReason: "Blurry scan; invoice number, due date, and total are missing"
    }
  ];
  return invoices.map(invoice => ({
    ...invoice,
    timeline: [{ text: "Invoice received", kind: "normal", at: invoice.receivedAt }],
    resolutions: {}
  }));
}
async function computeFileHash(file) {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new TypeError("computeFileHash requires a File or Blob with arrayBuffer().");
  }
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error("SHA-256 file hashing is unavailable in this browser context.");
  }
  const bytes = await file.arrayBuffer();
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}
function normalizeValue(value) {
  return String(value ?? "").toUpperCase().replace(/[\s-]+/g, "");
}
function normalizeInvoiceNumber(value) {
  return String(value ?? "")
    .trim()
    .toUpperCase()
    .replace(/(?:-R|[\s-]*(?:COPY|REMINDER))+\s*$/i, "")
    .replace(/[\s-]+/g, "");
}
function getStorage(storage) {
  let target = storage;
  if (!target) {
    try {
      target = globalThis.localStorage;
    } catch {
      target = fallbackStorage;
    }
  }
  target ??= fallbackStorage;
  if (!target || typeof target.getItem !== "function" || typeof target.setItem !== "function") {
    throw new Error("localStorage is unavailable.");
  }
  return target;
}
function loadCollection(key, storage) {
  const raw = getStorage(storage).getItem(key);
  if (raw === null) return [];
  const value = JSON.parse(raw);
  if (!Array.isArray(value)) {
    throw new TypeError(`Stored value for "${key}" must be an array.`);
  }
  return value;
}
function saveCollection(key, value, storage) {
  if (!Array.isArray(value)) {
    throw new TypeError(`Value for "${key}" must be an array.`);
  }
  getStorage(storage).setItem(key, JSON.stringify(value));
  return value;
}
function loadActiveInvoices(storage) {
  return loadCollection(STORAGE_KEYS.activeInvoices, storage);
}
function saveActiveInvoices(invoices, storage) {
  return saveCollection(STORAGE_KEYS.activeInvoices, invoices, storage);
}
function loadArchivedInvoices(storage) {
  return loadCollection(STORAGE_KEYS.archivedInvoices, storage);
}
function saveArchivedInvoices(invoices, storage) {
  return saveCollection(STORAGE_KEYS.archivedInvoices, invoices, storage);
}
function loadDuplicateHistory(storage) {
  return loadCollection(STORAGE_KEYS.duplicateHistory, storage);
}
function saveDuplicateHistory(history, storage) {
  return saveCollection(STORAGE_KEYS.duplicateHistory, history, storage);
}
function toDuplicateHistoryEntry(invoice) {
  if (!invoice || !invoice.fileHash) return null;
  return {
    fileHash: invoice.fileHash,
    invoiceId: invoice.id ?? "",
    vendor: invoice.vendor ?? "",
    invoiceNumber: invoice.invoiceNumber ?? "",
    receivedAt: invoice.receivedAt ?? "",
    archivedAt: new Date().toISOString()
  };
}
function recordDuplicateHistory(invoices, storage) {
  if (!Array.isArray(invoices)) {
    throw new TypeError("Invoices to record must be an array.");
  }
  const history = loadDuplicateHistory(storage);
  const knownHashes = new Set(history.map(entry => typeof entry === "string" ? entry : entry.fileHash));
  for (const invoice of invoices) {
    const entry = toDuplicateHistoryEntry(invoice);
    if (entry && !knownHashes.has(entry.fileHash)) {
      history.push(entry);
      knownHashes.add(entry.fileHash);
    }
  }
  return saveDuplicateHistory(history, storage);
}
function archiveActiveInvoices(storage) {
  const active = loadActiveInvoices(storage);
  const archived = loadArchivedInvoices(storage);
  recordDuplicateHistory(active, storage);
  saveArchivedInvoices([...archived, ...active], storage);
  saveActiveInvoices([], storage);
  return active;
}
function toCents(value) {
  const amount = typeof value === "string" ? Number(value.replace(/[$,\s]/g, "")) : Number(value);
  return Number.isFinite(amount) ? Math.round(amount * 100) : null;
}
function hasValue(value) {
  return value !== null && value !== undefined && String(value).trim() !== "";
}
function dateOnly(value) {
  if (!hasValue(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? null
    : Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}
function runChecks(invoice, allInvoices = []) {
  if (!invoice || typeof invoice !== "object") {
    throw new TypeError("runChecks requires an invoice object.");
  }
  if (!Array.isArray(allInvoices)) {
    throw new TypeError("allInvoices must be an array.");
  }
  const checks = [];
  const activeAndArchived = [...allInvoices, ...loadArchivedInvoices()];
  const history = loadDuplicateHistory();
  const otherInvoices = activeAndArchived.filter(candidate => candidate && candidate !== invoice && candidate.id !== invoice.id);
    if (hasValue(invoice.fileHash)) {
      const duplicate = otherInvoices.find(candidate => candidate.fileHash === invoice.fileHash);
      const historicDuplicate = history.find(entry =>
        (typeof entry === "string" ? entry : entry.fileHash) === invoice.fileHash
        && (typeof entry === "string" || entry.invoiceId !== invoice.id)
      );
      if (duplicate || historicDuplicate) {
        const reference = duplicate ?? (typeof historicDuplicate === "string" ? null : historicDuplicate);
        const referenceId = reference?.id ?? reference?.invoiceId;
        const isSampleInvoice = Boolean(reference && (
          String(referenceId || "").startsWith("sample-")
          || String(reference.fileHash || "").startsWith("sample-sha256-")
        ));
        const duplicateSource = reference
          ? (isSampleInvoice ? "pre-seeded sample invoice" : "previously uploaded invoice")
          : "previously archived invoice (source unavailable)";
        checks.push({
          code: "EXACT_FILE_DUPLICATE",
          severity: "high",
          title: isSampleInvoice ? "Duplicate matched a pre-seeded sample invoice" : "Duplicate file detected",
          message: `This upload exactly matches a ${duplicateSource}. Do not submit a second payment.`,
          duplicateSource,
          steps: ["Do not submit a second payment.", "Compare the duplicate against the existing record and archive or hold this copy."],
          ...(referenceId ? { duplicateRef: referenceId } : {})
        });
        return checks;
      }
  }
  const normalizedVendor = normalizeValue(invoice.vendor);
  const normalizedNumber = normalizeInvoiceNumber(invoice.invoiceNumber);
  const invoiceTotal = toCents(invoice.total);
  const invoiceDate = dateOnly(invoice.invoiceDate);
  const nearDuplicate = otherInvoices.find(candidate => {
    if (!normalizedVendor || normalizeValue(candidate.vendor) !== normalizedVendor) return false;
    const candidateNumber = normalizeInvoiceNumber(candidate.invoiceNumber);
    if (normalizedNumber && candidateNumber && normalizedNumber === candidateNumber) return true;
    const candidateTotal = toCents(candidate.total);
    const candidateDate = dateOnly(candidate.invoiceDate);
    return invoiceTotal !== null && candidateTotal === invoiceTotal
      && invoiceDate !== null && candidateDate !== null
      && Math.abs(invoiceDate - candidateDate) <= 14 * 24 * 60 * 60 * 1000;
  });
  if (nearDuplicate) {
    const nearDuplicateIsSample = String(nearDuplicate.id || "").startsWith("sample-")
      || String(nearDuplicate.fileHash || "").startsWith("sample-sha256-");
    const duplicateSource = nearDuplicateIsSample ? "pre-seeded sample invoice" : "previously uploaded invoice";
    checks.push({
      code: "NEAR_DUPLICATE",
      severity: "medium",
      title: "Possible near-duplicate",
      message: `This upload resembles a ${duplicateSource} based on invoice details.`,
      duplicateSource,
      steps: ["Compare the invoice number, date, and line items with the referenced invoice.", "Confirm with the vendor if the invoices are not clearly distinct."],
      ...(nearDuplicate.id ? { duplicateRef: nearDuplicate.id } : {})
    });
  }
  const lineItems = Array.isArray(invoice.lineItems) ? invoice.lineItems : [];
  const calculatedLines = lineItems.map(item => {
    const quantity = Number(item?.quantity ?? item?.qty);
    const unitPrice = toCents(item?.unitPrice);
    if (!Number.isFinite(quantity) || unitPrice === null) return null;
    return Math.round(quantity * unitPrice);
  });
  const subtotalCents = toCents(invoice.subtotal);
  const taxCents = toCents(invoice.tax);
  const totalCents = toCents(invoice.total);
  const invalidLine = calculatedLines.some(value => value === null);
  const calculatedSubtotal = invalidLine ? null : calculatedLines.reduce((sum, value) => sum + value, 0);
  const lineTotalsMismatch = lineItems.some((item, index) => {
    const printedLineTotal = toCents(item?.lineTotal);
    return printedLineTotal !== null && calculatedLines[index] !== null
      && Math.abs(printedLineTotal - calculatedLines[index]) > 1;
  });
  const subtotalMismatch = calculatedSubtotal !== null && subtotalCents !== null
    && Math.abs(calculatedSubtotal - subtotalCents) > 1;
  const totalMismatch = subtotalCents !== null && taxCents !== null && totalCents !== null
    && Math.abs(subtotalCents + taxCents - totalCents) > 1;
  if (invalidLine || lineTotalsMismatch || subtotalMismatch || totalMismatch) {
    checks.push({
      code: "MATH_ERROR",
      severity: "high",
      title: "Invoice math does not reconcile",
      message: "Recalculated line items, subtotal, tax, and printed total differ by more than $0.01.",
      steps: ["Recalculate each quantity × unit price.", "Verify the subtotal and tax against the original invoice.", "Request a corrected invoice if the printed total is wrong."]
    });
  }
  const missingFields = ["vendor", "invoiceNumber", "invoiceDate", "poNumber", "total", "dueDate"]
    .filter(field => !hasValue(invoice[field]));
  if (missingFields.length) {
    checks.push({
      code: "MISSING_FIELDS",
      severity: "medium",
      title: "Required invoice fields are missing",
      message: `Missing: ${missingFields.join(", ")}.`,
      steps: ["Check the original scan for each missing value.", "Request a clearer or corrected invoice if a value cannot be verified."]
    });
  }
  const dueDate = dateOnly(invoice.dueDate);
  const now = new Date();
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const ageLimit = today - 180 * 24 * 60 * 60 * 1000;
  const dateIssues = [];
  if (invoiceDate !== null && invoiceDate > today) dateIssues.push("invoice date is in the future");
  if (invoiceDate !== null && invoiceDate < ageLimit) dateIssues.push("invoice date is more than 180 days old");
  if (invoiceDate !== null && dueDate !== null && dueDate < invoiceDate) dateIssues.push("due date is earlier than invoice date");
  if (dateIssues.length) {
    checks.push({
      code: "WEIRD_DATES",
      severity: "medium",
      title: "Invoice dates need review",
      message: `Check the dates: ${dateIssues.join("; ")}.`,
      steps: ["Compare the invoice and due dates with the original document.", "Confirm any future-dated or older invoice with the vendor."]
    });
  }
  const approvedAccount = Object.entries(APPROVED_VENDOR_MASTER)
    .find(([vendor]) => normalizeValue(vendor) === normalizedVendor)?.[1];
  if (approvedAccount && hasValue(invoice.bankAccount) && invoice.bankAccount !== approvedAccount) {
    checks.push({
      code: "BANK_ACCOUNT_MISMATCH",
      severity: "high",
      title: "Bank account does not match approved vendor details",
      message: `The account on this invoice does not match the approved account ending ${approvedAccount.slice(-4)}.`,
      steps: ["Do not update payment details based on invoice instructions alone.", "Call the vendor using a previously verified phone number.", "Escalate any unverified change to the AP lead."]
    });
  }
  return checks;
}
function parseIsoDate(value) {
  if (!value) return "";
  const cleaned = String(value).replace(/[,]/g, "").trim();
  const slashMatch = cleaned.match(/(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);
  if (slashMatch) {
    let [, first, second, year] = slashMatch;
    if (year.length === 2) year = `20${year}`;
    const firstNumber = Number(first);
    const secondNumber = Number(second);
    const month = firstNumber > 12 ? secondNumber : firstNumber;
    const day = firstNumber > 12 ? firstNumber : secondNumber;
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }
  const monthMatch = cleaned.match(/(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/i);
  if (monthMatch) {
    const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
    const month = months.findIndex(name => monthMatch[1].toLowerCase().startsWith(name)) + 1;
    if (month > 0) return `${monthMatch[3]}-${String(month).padStart(2, "0")}-${String(monthMatch[2]).padStart(2, "0")}`;
  }
  return "";
}
function parseExtractedAmount(value) {
  if (!value) return null;
  const amount = Number(String(value).replace(/[$,£€\s]/g, ""));
  return Number.isFinite(amount) ? amount : null;
}
function parseExtractedInvoice(text) {
  const result = {
    vendor: "", invoiceNumber: "", invoiceDate: "", dueDate: "", poNumber: "", bankAccount: "",
    lineItems: [], subtotal: null, tax: null, total: null
  };
  const sourceText = String(text ?? "").replace(/\r/g, "");
  const normalizedText = sourceText
    .replace(/[-‐‑‒–]\s*\n\s*/g, "-")
    .replace(/[‐‑‒–]/g, "-")
    .replace(/\n+/g, " ")
    .replace(/[\t ]+/g, " ")
    .trim();
  const lines = sourceText.split("\n").map(line => line.trim()).filter(Boolean);
  const getLabeledValue = labels => {
    const pattern = new RegExp(`(?:${labels})\\s*:?\\s*([\\s\\S]*?)(?=\\s+(?:Vendor(?:\\s*Name)?|Supplier|Invoice\\s*(?:Number|No\\.?|#|Date)|Due\\s*Date|Purchase\\s*Order(?:\\s*\\(\\s*PO\\s*\\))?|PO\\s*(?:Number|No\\.?|#)?|Bank\\s*Account|Subtotal|Sub\\s*total|Tax|VAT|Grand\\s*Total|Total(?:\\s*Due)?|Amount\\s*Due)\\s*:?|$)`, "i");
    return normalizedText.match(pattern)?.[1]?.trim().replace(/^[:#\s-]+|[,;\s]+$/g, "") || "";
  };

  const labeledInvoiceMatch = normalizedText.match(/\bInvoice\s*(?:Number|No\.?|#)\s*:?\s*([A-Z0-9]+(?:[-–/][A-Z0-9]+)*)/i);
  const labeledInvoiceValue = labeledInvoiceMatch?.[1] || "";
  const validLabeledInvoiceValue = /\d/.test(labeledInvoiceValue)
    && (!/^\d+$/.test(labeledInvoiceValue) || labeledInvoiceValue.length >= 5)
    ? labeledInvoiceValue
    : "";
  const invoiceMatch = normalizedText.match(/\b(?:INV[-–]\d{4}[-–]\d{3,4}(?:-R)?|QF[-–]\d{4}[-–]\d{3}|[A-Z]{2,}-\d{3,4}(?:[-–][A-Z0-9]+)*)\b/i);
  result.invoiceNumber = (validLabeledInvoiceValue || invoiceMatch?.[0] || "").replace(/[–]/g, "-");

  const poMatch = normalizedText.match(/\b(PO[-–]\d+)\b/i)
    || normalizedText.match(/\bPO\s*[:#]?\s*(\S+)/i);
  result.poNumber = (poMatch?.[1] || "").replace(/[–]/g, "-").replace(/[.,;:]$/, "");

  const maskedAccountMatch = normalizedText.match(/\*{2,4}\d{4}\b/);
  const labeledAccountMatch = normalizedText.match(/(?:Bank\s*)?Account\s*Number\s*:\s*([^\s,;]+)/i);
  result.bankAccount = maskedAccountMatch?.[0] || labeledAccountMatch?.[1] || "";

  const invoiceDateValue = getLabeledValue("Invoice\\s*Date|Date\\s*(?:of\\s*)?Invoice");
  if (invoiceDateValue) result.invoiceDate = parseIsoDate(invoiceDateValue);
  if (!result.invoiceDate) {
    const dateMatch = normalizedText.match(/\b(?:\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4}|(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[a-z]*\.?\s+\d{1,2},?\s+\d{4})\b/i);
    if (dateMatch) result.invoiceDate = parseIsoDate(dateMatch[0]);
  }
  const dueDateValue = getLabeledValue("Due\\s*Date|Payment\\s*Due");
  if (dueDateValue) result.dueDate = parseIsoDate(dueDateValue);

  const vendorValue = getLabeledValue("Vendor(?:\\s*Name)?|Supplier|From");
  if (vendorValue) {
    result.vendor = vendorValue.slice(0, 80);
  } else {
    const candidates = lines.filter(line => /[A-Za-z]/.test(line) && !/(invoice|amount|date|total|bill to|tax|page)/i.test(line));
    result.vendor = candidates[0] ? candidates[0].slice(0, 80) : "";
  }

  const getLabeledAmount = labels => {
    const pattern = new RegExp(`\\b(?:${labels})\\b\\s*:?\\s*([$£€]?\\s*[\\d][\\d,]*(?:\\.\\d{1,2})?)`, "i");
    const match = normalizedText.match(pattern);
    return match ? parseExtractedAmount(match[1]) : null;
  };
  result.subtotal = getLabeledAmount("subtotal|sub\\s*total");
  const taxMatch = normalizedText.match(/\b(?:Tax|VAT|GST)\s*(?:\([^)]*\))?\s*:?\s*\$?([\d,]+\.\d{2})/i);
  result.tax = taxMatch ? parseExtractedAmount(taxMatch[1]) : null;

  const totalMatch = normalizedText.match(/\b(?:Total\s+Due|Amount\s+Due|Grand\s+Total|(?<!Line\s)(?<!Sub)Total)\s*:?\s*\$?([\d,]+\.\d{2})/i);
  result.total = totalMatch ? parseExtractedAmount(totalMatch[1]) : null;

  for (const line of lines) {
    const match = line.match(/^(.{3,}?)[\s]+(\d+(?:\.\d+)?)\s+[$£€]?([\d,]+(?:\.\d{1,2})?)\s+[$£€]?([\d,]+(?:\.\d{1,2})?)$/);
    if (match) {
      result.lineItems.push({
        description: match[1].trim(),
        quantity: Number(match[2]),
        unitPrice: parseExtractedAmount(match[3]),
        lineTotal: parseExtractedAmount(match[4])
      });
    }
  }
  return result;
}
async function recognizeInvoiceFile(file) {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  let pdf = null;
  let pdfPages = [];

  if (isPdf) {
    if (!globalThis.pdfjsLib) throw new Error("PDF text extraction support is unavailable.");
    pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const pageText = content.items.map(item => `${item.str || ""}${item.hasEOL ? "\n" : " "}`).join("").trim();
      pdfPages.push({ page, text: pageText });
    }

    const extractedText = pdfPages.map(page => page.text).filter(Boolean).join("\n");
    if (extractedText.replace(/\s/g, "").length >= 50) return extractedText;
  }

  if (!globalThis.Tesseract) throw new Error("OCR library is unavailable.");
  let worker = null;
  try {
    if (typeof Tesseract.createWorker === "function") {
      worker = await Tesseract.createWorker("eng", 1, { logger: () => {} });
      if (typeof worker.loadLanguage === "function") await worker.loadLanguage("eng");
      if (typeof worker.initialize === "function") await worker.initialize("eng");
    }

    if (isPdf) {
      const pages = [];
      for (const { page, text } of pdfPages) {
        const viewport = page.getViewport({ scale: 1.8 });
        const canvas = document.createElement("canvas");
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
        if (!blob) continue;
        const result = worker
          ? await worker.recognize(blob)
          : await Tesseract.recognize(blob, "eng");
        pages.push(result.data?.text || result.text || text);
      }
      return pages.join("\n");
    }

    const result = worker
      ? await worker.recognize(file)
      : await Tesseract.recognize(file, "eng");
    return result.data?.text || result.text || "";
  } finally {
    if (worker && typeof worker.terminate === "function") await worker.terminate();
  }
}
function normalizeExtractedInvoice(invoice) {
  return {
    id: `upload-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`,
    vendor: invoice.vendor,
    invoiceNumber: invoice.invoiceNumber,
    invoiceDate: invoice.invoiceDate,
    dueDate: invoice.dueDate,
    poNumber: invoice.poNumber,
    bankAccount: invoice.bankAccount || "",
    lineItems: invoice.lineItems.map(item => ({
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal
    })),
    subtotal: invoice.subtotal,
    tax: invoice.tax,
    total: invoice.total,
    fileName: "",
    mimeType: "",
    fileHash: "",
    previewUrl: "",
    receivedAt: new Date().toISOString(),
    status: "Needs Human Look",
    flagReason: "OCR extraction results",
    checks: [],
    timeline: [{ text: "Invoice received", kind: "normal", at: new Date().toISOString() }],
    resolutions: {}
  };
}
const InvoiceCheck = Object.freeze({
  APPROVED_VENDOR_MASTER,
  STORAGE_KEYS,
  getSampleInvoices,
  computeFileHash,
  normalizeValue,
  normalizeInvoiceNumber,
  loadActiveInvoices,
  saveActiveInvoices,
  loadArchivedInvoices,
  saveArchivedInvoices,
  loadDuplicateHistory,
  saveDuplicateHistory,
  recordDuplicateHistory,
  archiveActiveInvoices,
  parseIsoDate,
  parseExtractedAmount,
  parseExtractedInvoice,
  runChecks
});
if (typeof globalThis !== "undefined") {
  globalThis.InvoiceCheck = InvoiceCheck;
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = InvoiceCheck;
}
if (typeof document !== "undefined") {
  const STATUS = Object.freeze({
    safe: "AI Checked — Safe",
    review: "Needs Human Look",
    approved: "Approved by Human",
    hold: "On Hold / Escalated",
    paid: "Paid / Closed",
    archived: "Archive"
  });
  const FILTERS = ["All", STATUS.review, STATUS.safe, STATUS.approved, STATUS.hold, STATUS.paid, STATUS.archived];
  const FINAL_STATUSES = new Set([STATUS.approved, STATUS.hold, STATUS.paid, STATUS.archived]);
  const ui = (() => {
    const tableBody = document.querySelector(".invoice-table tbody");
    const reviewPanel = document.querySelector(".review-panel");
    const filterButtons = [...document.querySelectorAll(".filter-pill")];
    const uploadInput = document.querySelector("#invoice-files");
    const uploadZone = document.querySelector(".upload-section");
    const modal = document.querySelector(".modal-backdrop");
    if (!tableBody || !reviewPanel || !uploadInput || !uploadZone || !modal) return null;
    const state = {
      activeInvoices: [],
      archivedInvoices: [],
      selectedId: null,
      modalInvoiceId: null,
      filter: "All",
      isRendering: false
    };
    let toastTimer;
    let toast = document.querySelector("[data-app-toast]");
    if (!toast) {
      toast = document.createElement("div");
      toast.dataset.appToast = "";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      Object.assign(toast.style, {
        position: "fixed",
        zIndex: "50",
        right: "20px",
        bottom: "20px",
        maxWidth: "min(420px, calc(100vw - 40px))",
        padding: "12px 16px",
        border: "1px solid #d5e0da",
        borderRadius: "8px",
        color: "#284538",
        background: "#ffffff",
        boxShadow: "0 8px 28px rgba(27,43,56,.14)",
        fontSize: "13px",
        opacity: "0",
        pointerEvents: "none",
        transition: "opacity .18s ease"
      });
      document.body.append(toast);
    }
    function showToast(message, isError = false) {
      toast.textContent = message;
      toast.style.color = isError ? "#8f3535" : "#284538";
      toast.style.borderColor = isError ? "#eccaca" : "#d5e0da";
      toast.style.opacity = "1";
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.style.opacity = "0"; }, 4000);
    }
    function escapeHtml(value) {
      return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
      })[character]);
    }
    function formatMoney(value) {
      const amount = Number(value);
      return Number.isFinite(amount)
        ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount)
        : "";
    }
    function parseAmount(value) {
      if (value === null || value === undefined || String(value).trim() === "") return null;
      const amount = Number(String(value).replace(/[$,\s]/g, ""));
      return Number.isFinite(amount) ? amount : null;
    }
    function formatDate(value) {
      if (!value) return "—";
      const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
      return Number.isNaN(date.getTime())
        ? String(value)
        : new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
    }
    function getCurrentInvoice() {
      return state.activeInvoices.find(invoice => invoice.id === state.selectedId)
        ?? state.archivedInvoices.find(invoice => invoice.id === state.selectedId)
        ?? null;
    }
    function allKnownInvoices() {
      return [...state.activeInvoices, ...state.archivedInvoices];
    }
    function saveState() {
      try {
        saveActiveInvoices(state.activeInvoices);
        saveArchivedInvoices(state.archivedInvoices);
      } catch (error) {
        showToast(`Could not save invoice changes: ${error.message}`, true);
      }
    }
    function updateChecks(invoice, refreshStatus = true, candidates = state.activeInvoices, overrideFinalStatus = false) {
      invoice.checks = runChecks(invoice, candidates);
      if (refreshStatus && (overrideFinalStatus || !FINAL_STATUSES.has(invoice.status))) {
        invoice.status = invoice.checks.length ? STATUS.review : STATUS.safe;
      }
      if (!Array.isArray(invoice.timeline)) invoice.timeline = [];
      if (!invoice.timeline.some(entry => entry.text.startsWith("Automated checks complete"))) {
        invoice.timeline.push({
          text: `Automated checks complete · ${invoice.checks.length} flag${invoice.checks.length === 1 ? "" : "s"} found`,
          kind: invoice.checks.length ? "alert" : "normal",
          at: new Date().toISOString()
        });
      }
      invoice.flagReason = invoice.checks.length
        ? invoice.checks.map(check => check.title).join("; ")
        : "";
      return invoice.checks;
    }
    function updateAllChecks(refreshStatus = true) {
      state.activeInvoices.forEach((invoice, index) => {
        updateChecks(invoice, refreshStatus, state.activeInvoices.slice(0, index));
      });
      for (const invoice of state.archivedInvoices) updateChecks(invoice, false);
    }
    function releasePreview(invoice) {
      if (invoice?.previewUrl?.startsWith("blob:")) URL.revokeObjectURL(invoice.previewUrl);
    }
    function statusClass(status) {
      if (status === STATUS.safe) return "badge-green";
      if (status === STATUS.review) return "badge-amber";
      if (status === STATUS.approved) return "badge-blue";
      if (status === STATUS.hold) return "badge-red";
      return "badge";
    }
    function statusShort(status) {
      return ({
        [STATUS.safe]: "AI checked · safe",
        [STATUS.review]: "Human look",
        [STATUS.approved]: "Approved",
        [STATUS.hold]: "Escalated",
        [STATUS.paid]: "Paid / closed",
        [STATUS.archived]: "Archive"
      })[status] ?? status;
    }
    function invoiceReason(invoice) {
      if (!invoice.checks?.length) {
        if (invoice.status === STATUS.approved) return "Approved by AP clerk";
        if (invoice.status === STATUS.paid) return "Payment completed";
        if (invoice.status === STATUS.hold) return "On hold / escalated";
        if (invoice.status === STATUS.archived) return "Archived from prior week";
        return "No issues detected";
      }
      return invoice.checks.slice(0, 2).map(check => check.title).join("; ");
    }
    function sortByPriority(invoices) {
      return [...invoices].sort((a, b) => {
        const aReview = a.status === STATUS.review ? 0 : 1;
        const bReview = b.status === STATUS.review ? 0 : 1;
        if (aReview !== bReview) return aReview - bReview;
        const aDate = Date.parse(a.invoiceDate || "") || 0;
        const bDate = Date.parse(b.invoiceDate || "") || 0;
        return bDate - aDate;
      });
    }
    function invoicesForFilter(filter = state.filter) {
      if (filter === STATUS.archived) return state.archivedInvoices;
      const active = filter === "All"
        ? state.activeInvoices
        : state.activeInvoices.filter(invoice => invoice.status === filter);
      return filter === "All" ? [...active, ...state.archivedInvoices] : active;
    }
    function updateFilterCounts() {
      const counts = {
        "All": state.activeInvoices.length + state.archivedInvoices.length,
        [STATUS.review]: state.activeInvoices.filter(invoice => invoice.status === STATUS.review).length,
        [STATUS.safe]: state.activeInvoices.filter(invoice => invoice.status === STATUS.safe).length,
        [STATUS.approved]: state.activeInvoices.filter(invoice => invoice.status === STATUS.approved).length,
        [STATUS.hold]: state.activeInvoices.filter(invoice => invoice.status === STATUS.hold).length,
        [STATUS.paid]: state.activeInvoices.filter(invoice => invoice.status === STATUS.paid).length,
        [STATUS.archived]: state.archivedInvoices.length
      };
      filterButtons.forEach((button, index) => {
        const filter = FILTERS[index];
        button.dataset.filter = filter;
        button.setAttribute("aria-pressed", String(filter === state.filter));
        button.classList.toggle("is-active", filter === state.filter);
        const count = button.querySelector(".count");
        if (count) count.textContent = String(counts[filter] ?? 0);
      });
      const countHeading = document.querySelector(".heading-count");
      if (countHeading) countHeading.textContent = String(invoicesForFilter().length);
      const safeAction = document.querySelector("[data-safe-action]");
      if (safeAction) safeAction.hidden = state.filter !== STATUS.safe;
      const footnote = document.querySelector(".table-footnote");
      if (footnote) {
        const total = invoicesForFilter().length;
        footnote.textContent = total
          ? `Showing ${total} invoice${total === 1 ? "" : "s"} · Needs human review first`
          : "No invoices in this view";
      }
    }
    function renderSummary() {
      const summary = document.querySelector(".summary-meta");
      if (!summary) return;
      const now = new Date();
      const monday = new Date(now);
      monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
      const dateText = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "long", year: "numeric" }).format(monday);
      const total = state.activeInvoices.reduce((sum, invoice) => sum + (Number(invoice.total) || 0), 0);
      summary.innerHTML = `<span class="week-date"><span class="status-dot" aria-hidden="true"></span> Week of ${escapeHtml(dateText)}</span>
        <span class="summary-divider" aria-hidden="true"></span>
        <span><strong>${state.activeInvoices.length}</strong> invoices in queue</span>
        <span class="summary-divider" aria-hidden="true"></span>
        <span><strong>${formatMoney(total)}</strong> total value</span>`;
    }
    function renderQueue(refreshReview = true) {
      updateFilterCounts();
      const invoices = sortByPriority(invoicesForFilter());
      tableBody.replaceChildren();
      if (!invoices.length) {
        const row = document.createElement("tr");
        row.innerHTML = '<td class="empty-state" colspan="7">No invoices match this filter. Upload a file or load the sample invoices.</td>';
        tableBody.append(row);
      }
      for (const invoice of invoices) {
        const row = document.createElement("tr");
        row.tabIndex = 0;
        row.dataset.invoiceId = invoice.id;
        row.setAttribute("aria-label", `Review ${invoice.vendor || "unknown vendor"}, invoice ${invoice.invoiceNumber || "number missing"}`);
        const status = invoice.status || STATUS.review;
        const reason = invoiceReason(invoice);
        row.innerHTML = `
          <td><span class="badge ${statusClass(status)}"><span class="badge-dot"></span> ${escapeHtml(statusShort(status))}</span></td>
          <td><span class="vendor-name">${escapeHtml(invoice.vendor || "Vendor not identified")}</span><span class="cell-subtext">${escapeHtml(invoice.department || invoice.fileName || "Invoice")}</span></td>
          <td class="mono">${escapeHtml(invoice.invoiceNumber || "—")}</td>
          <td>${escapeHtml(formatDate(invoice.invoiceDate))}</td>
          <td class="numeric amount">${escapeHtml(formatMoney(invoice.total) || "—")}</td>
          <td><span class="flag-indicator ${invoice.checks?.length ? "flag-amber" : status === STATUS.hold ? "flag-red" : "flag-green"}"></span>${escapeHtml(reason)}</td>
          <td><button class="quick-link" type="button" data-review-invoice="${escapeHtml(invoice.id)}">Review <span aria-hidden="true">→</span></button></td>`;
        tableBody.append(row);
      }
      renderSummary();
      if (refreshReview && state.selectedId && reviewPanel && !reviewPanel.hidden) {
        renderReview();
      }
    }
    function getDuplicateComparison(checks) {
      const duplicateCheck = checks.find(check => check.duplicateRef);
      if (!duplicateCheck) return null;
      const reference = allKnownInvoices().find(invoice => invoice.id === duplicateCheck.duplicateRef);
      if (reference) return { check: duplicateCheck, invoice: reference };
      const history = loadDuplicateHistory();
      const historyEntry = history.find(entry => typeof entry !== "string" && entry.invoiceId === duplicateCheck.duplicateRef);
      return historyEntry ? {
        check: duplicateCheck,
        invoice: {
          ...historyEntry,
          id: historyEntry.invoiceId,
          status: STATUS.archived,
          total: null,
          invoiceDate: ""
        }
      } : { check: duplicateCheck, invoice: null };
    }
    function renderMockDocument(invoice) {
      const lines = Array.isArray(invoice.lineItems) ? invoice.lineItems : [];
      return `<div class="mock-paper">
        <div class="mock-doc-top"><div><span class="mock-logo">${escapeHtml(invoice.vendor || "VENDOR")}</span><span class="mock-caption">INVOICE DOCUMENT</span></div>
          <div class="mock-invoice-label">INVOICE <strong>${escapeHtml(invoice.invoiceNumber || "—")}</strong></div></div>
        <div class="mock-rule"></div>
        <div class="mock-address-grid">
          <div><span class="mock-label">BILL TO</span><strong>City Council</strong><span>Accounts Payable</span></div>
          <div><span class="mock-label">INVOICE DATE</span><strong>${escapeHtml(formatDate(invoice.invoiceDate))}</strong><span class="mock-label mock-space">DUE DATE</span><strong>${escapeHtml(formatDate(invoice.dueDate))}</strong></div>
        </div><div class="mock-line"></div>
        <div class="mock-table-head"><span>DESCRIPTION</span><span>QTY</span><span>UNIT PRICE</span><span>AMOUNT</span></div><div class="mock-line"></div>
        ${lines.length ? lines.map(line => `<div class="mock-item"><span>${escapeHtml(line.description || "—")}</span><span>${escapeHtml(line.quantity ?? line.qty ?? "—")}</span><span>${escapeHtml(formatMoney(line.unitPrice) || "—")}</span><span>${escapeHtml(formatMoney(line.lineTotal) || "—")}</span></div>`).join("") : '<div class="mock-item"><span>No line items extracted</span><span>—</span><span>—</span><span>—</span></div>'}
        <div class="mock-totals"><span>Subtotal</span><strong>${escapeHtml(formatMoney(invoice.subtotal) || "—")}</strong><span>Tax</span><strong>${escapeHtml(formatMoney(invoice.tax) || "—")}</strong><span>Total due</span><strong class="mock-total">${escapeHtml(formatMoney(invoice.total) || "—")}</strong></div>
        <div class="mock-thankyou">Preview generated from extracted fields. Verify against original.</div></div>`;
    }
    function renderTimeline(invoice) {
      const entries = Array.isArray(invoice.timeline) ? invoice.timeline : [];
      if (!entries.length) return '<li><span class="timeline-dot timeline-dot-green"></span><div><strong>Invoice received</strong><span>No activity recorded yet</span></div></li>';
      return [...entries].reverse().map(entry => `<li><span class="timeline-dot ${entry.kind === "alert" ? "timeline-dot-amber" : "timeline-dot-green"}"></span><div><strong>${escapeHtml(entry.text)}</strong><span>${escapeHtml(new Date(entry.at).toLocaleString())}</span></div></li>`).join("");
    }
    function renderReview() {
      const invoice = getCurrentInvoice();
      if (!invoice) {
        reviewPanel.hidden = true;
        return;
      }
      const checks = invoice.checks || [];
      const hasChecks = checks.length > 0;
      const safe = checks.length === 0;
      const lines = Array.isArray(invoice.lineItems) ? invoice.lineItems : [];
      const fileName = invoice.fileName || "Sample invoice preview";
      let preview;
      let previewLabel = "Sample document preview · Verify details against the original file";
      if (invoice.previewUrl && /^image\//i.test(invoice.mimeType || "")) {
        preview = `<img class="uploaded-preview-image" src="${escapeHtml(invoice.previewUrl)}" alt="Uploaded invoice preview">`;
        previewLabel = "Uploaded image preview · Verify details against the original file";
      } else if (invoice.previewUrl && (/\.pdf$/i.test(fileName) || invoice.mimeType === "application/pdf")) {
        preview = `<iframe class="uploaded-preview-pdf" src="${escapeHtml(invoice.previewUrl)}" title="Uploaded invoice PDF preview"></iframe>`;
        previewLabel = "Uploaded PDF preview · Verify extracted details against the original file";
      } else {
        preview = renderMockDocument(invoice);
      }
      const resolutionState = invoice.resolutions || {};
      const flagsMarkup = hasChecks
        ? checks.map(check => `<div class="flag-card ${check.code === "EXACT_FILE_DUPLICATE" || check.code === "NEAR_DUPLICATE" ? "flag-card-duplicate" : ""}">
            <span class="flag-card-icon" aria-hidden="true">!</span>
            <div class="flag-card-content"><strong>${escapeHtml(check.title)}</strong><p>${escapeHtml(check.message)}</p>
              ${(check.steps || []).map((step, index) => `<label class="resolution-check"><input type="checkbox" data-resolution-code="${escapeHtml(check.code)}" data-resolution-index="${index}" ${resolutionState[check.code]?.[index] ? "checked" : ""}> ${escapeHtml(step)}</label>`).join("")}
            </div></div>`).join("")
        : '<p class="no-flags">No automated flags. Review the original scan before approving.</p>';
      const duplicate = getDuplicateComparison(checks);
      const duplicateMarkup = duplicate ? `<div class="duplicate-card ${duplicate.check.code === "EXACT_FILE_DUPLICATE" ? "duplicate-card-danger" : ""}"><div class="duplicate-heading"><span>Side-by-side duplicate comparison</span><span class="duplicate-placeholder">${duplicate.check.code === "EXACT_FILE_DUPLICATE" ? (duplicate.check.duplicateSource === "pre-seeded sample invoice" ? "SAMPLE MATCH" : duplicate.check.duplicateSource === "previously uploaded invoice" ? "UPLOAD MATCH" : "ARCHIVE MATCH") : duplicate.check.duplicateSource === "pre-seeded sample invoice" ? "SAMPLE SIMILAR" : duplicate.check.duplicateSource === "previously uploaded invoice" ? "UPLOAD SIMILAR" : "POSSIBLE MATCH"}</span></div>
        <div class="duplicate-comparison-grid">
          <div><span class="comparison-label">Current invoice</span><strong>${escapeHtml(invoice.invoiceNumber || "—")}</strong><span>${escapeHtml(invoice.vendor || "Unknown vendor")}</span><span>${escapeHtml(formatDate(invoice.invoiceDate))} · ${escapeHtml(formatMoney(invoice.total) || "—")}</span></div>
          <div><span class="comparison-label">Matching invoice</span><strong>${escapeHtml(duplicate.invoice?.invoiceNumber || "Reference unavailable")}</strong><span>${escapeHtml(duplicate.invoice?.vendor || duplicate.check.duplicateRef || "Archived duplicate")}</span><span>${escapeHtml(formatDate(duplicate.invoice?.invoiceDate))} · ${escapeHtml(formatMoney(duplicate.invoice?.total) || "—")}</span></div>
        </div></div>` : "";
      const badgeBanner = safe
        ? '<div class="verdict-banner verdict-safe"><span class="verdict-icon" aria-hidden="true">✓</span><div><strong>Safe to Approve</strong><span>Automated checks found no issues.</span></div></div>'
        : '<div class="verdict-banner verdict-warning"><span class="verdict-icon" aria-hidden="true">!</span><div><strong>Needs a Human Look</strong><span>Review the flagged details before taking action.</span></div></div>';
      reviewPanel.innerHTML = `
        <div class="review-header"><div><p class="eyebrow">INVOICE REVIEW</p><h2 id="review-heading">${escapeHtml(invoice.vendor || "Vendor not identified")} <span class="review-invoice-number">${escapeHtml(invoice.invoiceNumber || "Invoice number missing")}</span></h2></div>
          <button class="icon-button" type="button" aria-label="Close invoice review" data-close-review>×</button></div>
        <div class="review-body">
          <div class="document-column"><div class="preview-toolbar"><span><span class="preview-file-icon">${invoice.mimeType === "application/pdf" || /\.pdf$/i.test(fileName) ? "PDF" : invoice.previewUrl ? "IMG" : "MOCK"}</span> ${escapeHtml(fileName)}</span>
            ${invoice.previewUrl ? `<a class="text-button" href="${escapeHtml(invoice.previewUrl)}" target="_blank" rel="noopener">Open original ↗</a>` : ""}</div>
            <div class="document-preview" aria-label="Invoice document preview">${preview}</div><p class="preview-caption">${escapeHtml(previewLabel)}</p></div>
          <div class="details-column">${badgeBanner}
            <p class="review-notice">Checks run on the fields shown below—review against the original scan before approving so a bad scan doesn't cause a silent mistake.</p>
            <form class="invoice-fields" autocomplete="off"><div class="field-grid">
              <label class="field field-wide">Vendor Name<input data-field="vendor" type="text" value="${escapeHtml(invoice.vendor)}"></label>
              <label class="field">Invoice #<input data-field="invoiceNumber" type="text" value="${escapeHtml(invoice.invoiceNumber)}"></label>
              <label class="field">Invoice Date<input data-field="invoiceDate" type="date" value="${escapeHtml(invoice.invoiceDate)}"></label>
              <label class="field">Due Date<input data-field="dueDate" type="date" value="${escapeHtml(invoice.dueDate)}"></label>
              <label class="field">PO #<input data-field="poNumber" type="text" value="${escapeHtml(invoice.poNumber)}"></label>
              <label class="field">Bank Account<input data-field="bankAccount" type="text" value="${escapeHtml(invoice.bankAccount)}" autocomplete="off"></label>
            </div>
            <div class="subsection-title"><h3>Line Items</h3><button class="text-button" type="button" data-add-line>＋ Add Row</button></div>
            <div class="line-items-wrap"><table class="line-items-table"><thead><tr><th>Description</th><th>QTY</th><th>UNIT PRICE</th><th>LINE TOTAL</th></tr></thead>
              <tbody>${lines.map((line, index) => `<tr><td><input data-line-index="${index}" data-line-field="description" aria-label="Description" value="${escapeHtml(line.description)}"></td>
                <td><input data-line-index="${index}" data-line-field="quantity" aria-label="Quantity" inputmode="decimal" value="${escapeHtml(line.quantity ?? line.qty ?? "")}"></td>
                <td><input data-line-index="${index}" data-line-field="unitPrice" aria-label="Unit price" inputmode="decimal" value="${escapeHtml(formatMoney(line.unitPrice))}"></td>
                <td><input data-line-index="${index}" data-line-field="lineTotal" aria-label="Line total" inputmode="decimal" value="${escapeHtml(formatMoney(line.lineTotal))}"></td></tr>`).join("")}</tbody>
              </table></div>
            <div class="amount-fields">
              <label class="field">Subtotal<input data-field="subtotal" type="text" inputmode="decimal" value="${escapeHtml(formatMoney(invoice.subtotal))}"></label>
              <label class="field">Tax<input data-field="tax" type="text" inputmode="decimal" value="${escapeHtml(formatMoney(invoice.tax))}"></label>
              <label class="field total-field">Total<input data-field="total" type="text" inputmode="decimal" value="${escapeHtml(formatMoney(invoice.total))}"></label>
            </div></form>
            <section class="flags-section" aria-labelledby="flags-heading"><div class="subsection-title"><h3 id="flags-heading">Flags &amp; checks</h3><span class="flag-count">${checks.length} ${checks.length === 1 ? "flag" : "flags"}</span></div>
              <div class="flag-list">${flagsMarkup}</div>${duplicateMarkup}</section>
            <div class="review-actions">
              <button class="button button-primary" type="button" data-action="approve">Approve (Human)</button>
              <button class="button button-secondary" type="button" data-action="hold">Put On Hold / Escalate</button>
              <button class="button button-secondary" type="button" data-action="paid">Mark Paid / Closed</button>
              <button class="button button-text-action" type="button" data-action="copy-internal">Copy Escalation Note (Internal Team)</button>
              <button class="button button-text-action" type="button" data-action="copy-supplier">Copy Correction Request (Supplier)</button>
              <button class="button button-alert button-call-action" type="button" data-action="call">☎ &nbsp;Call Fraud / AP Lead</button>
            </div>
            <section class="timeline-section" aria-labelledby="timeline-heading"><h3 id="timeline-heading">Activity</h3><ol class="timeline">${renderTimeline(invoice)}</ol></section>
          </div>
        </div>`;
      reviewPanel.hidden = false;
    }
    function refreshReviewSummary() {
      const invoice = getCurrentInvoice();
      if (!invoice || reviewPanel.hidden) return;
      const details = reviewPanel.querySelector(".details-column");
      if (!details) return;
      const currentBanner = details.querySelector(".verdict-banner");
      const safe = invoice.checks?.length === 0;
      const nextBanner = document.createElement("div");
      nextBanner.className = `verdict-banner ${safe ? "verdict-safe" : "verdict-warning"}`;
      nextBanner.innerHTML = safe
        ? '<span class="verdict-icon" aria-hidden="true">✓</span><div><strong>Safe to Approve</strong><span>Automated checks found no issues.</span></div>'
        : '<span class="verdict-icon" aria-hidden="true">!</span><div><strong>Needs a Human Look</strong><span>Review the flagged details before taking action.</span></div>';
      currentBanner?.replaceWith(nextBanner);
      const flagsSection = details.querySelector(".flags-section");
      if (flagsSection) {
        const temporary = document.createElement("div");
        temporary.innerHTML = renderReviewFlags(invoice);
        flagsSection.replaceWith(temporary.firstElementChild);
      }
    }
    function renderReviewFlags(invoice) {
      const checks = invoice.checks || [];
      const resolutions = invoice.resolutions || {};
      const flagsMarkup = checks.length
        ? checks.map(check => `<div class="flag-card ${check.code === "EXACT_FILE_DUPLICATE" || check.code === "NEAR_DUPLICATE" ? "flag-card-duplicate" : ""}"><span class="flag-card-icon" aria-hidden="true">!</span><div class="flag-card-content">
          <strong>${escapeHtml(check.title)}</strong><p>${escapeHtml(check.message)}</p>
          ${(check.steps || []).map((step, index) => `<label class="resolution-check"><input type="checkbox" data-resolution-code="${escapeHtml(check.code)}" data-resolution-index="${index}" ${resolutions[check.code]?.[index] ? "checked" : ""}> ${escapeHtml(step)}</label>`).join("")}
          </div></div>`).join("")
        : '<p class="no-flags">No automated flags. Review the original scan before approving.</p>';
      const duplicate = getDuplicateComparison(checks);
      const duplicateMarkup = duplicate ? `<div class="duplicate-card ${duplicate.check.code === "EXACT_FILE_DUPLICATE" ? "duplicate-card-danger" : ""}"><div class="duplicate-heading"><span>Side-by-side duplicate comparison</span><span class="duplicate-placeholder">${duplicate.check.code === "EXACT_FILE_DUPLICATE" ? (duplicate.check.duplicateSource === "pre-seeded sample invoice" ? "SAMPLE MATCH" : duplicate.check.duplicateSource === "previously uploaded invoice" ? "UPLOAD MATCH" : "ARCHIVE MATCH") : duplicate.check.duplicateSource === "pre-seeded sample invoice" ? "SAMPLE SIMILAR" : duplicate.check.duplicateSource === "previously uploaded invoice" ? "UPLOAD SIMILAR" : "POSSIBLE MATCH"}</span></div>
        <div class="duplicate-comparison-grid"><div><span class="comparison-label">Current invoice</span><strong>${escapeHtml(invoice.invoiceNumber || "—")}</strong><span>${escapeHtml(invoice.vendor || "Unknown vendor")}</span><span>${escapeHtml(formatDate(invoice.invoiceDate))} · ${escapeHtml(formatMoney(invoice.total) || "—")}</span></div>
        <div><span class="comparison-label">Matching invoice</span><strong>${escapeHtml(duplicate.invoice?.invoiceNumber || "Reference unavailable")}</strong><span>${escapeHtml(duplicate.invoice?.vendor || duplicate.check.duplicateRef || "Archived duplicate")}</span><span>${escapeHtml(formatDate(duplicate.invoice?.invoiceDate))} · ${escapeHtml(formatMoney(duplicate.invoice?.total) || "—")}</span></div></div></div>` : "";
      return `<section class="flags-section" aria-labelledby="flags-heading"><div class="subsection-title"><h3 id="flags-heading">Flags &amp; checks</h3><span class="flag-count">${checks.length} ${checks.length === 1 ? "flag" : "flags"}</span></div><div class="flag-list">${flagsMarkup}</div>${duplicateMarkup}</section>`;
    }
    function addTimelineEntry(invoice, text, kind = "normal") {
      if (!Array.isArray(invoice.timeline)) invoice.timeline = [];
      invoice.timeline.push({ text, kind, at: new Date().toISOString() });
    }
    function setInvoiceStatus(invoice, status, message) {
      invoice.status = status;
      addTimelineEntry(invoice, message, status === STATUS.hold ? "alert" : "normal");
      saveState();
      renderQueue();
      if (state.selectedId === invoice.id) renderReview();
      showToast(message);
    }
    function readFormValue(input) {
      const field = input.dataset.field;
      if (["subtotal", "tax", "total"].includes(field)) return parseAmount(input.value);
      return input.value.trim();
    }
    function handleReviewInput(event) {
      const invoice = getCurrentInvoice();
      if (!invoice) return;
      const input = event.target;
      if (input.matches("[data-field]")) {
        invoice[input.dataset.field] = readFormValue(input);
      } else if (input.matches("[data-line-field]")) {
        const index = Number(input.dataset.lineIndex);
        const field = input.dataset.lineField;
        if (!Array.isArray(invoice.lineItems)) invoice.lineItems = [];
        if (!invoice.lineItems[index]) invoice.lineItems[index] = { description: "", quantity: null, unitPrice: null, lineTotal: null };
        invoice.lineItems[index][field] = ["quantity", "unitPrice", "lineTotal"].includes(field)
          ? parseAmount(input.value)
          : input.value.trim();
      } else {
        return;
      }
      updateChecks(invoice, true, state.activeInvoices, true);
      saveState();
      renderQueue(false);
      refreshReviewSummary();
    }
    function addLineItem() {
      const invoice = getCurrentInvoice();
      if (!invoice) return;
      if (!Array.isArray(invoice.lineItems)) invoice.lineItems = [];
      invoice.lineItems.push({ description: "", quantity: null, unitPrice: null, lineTotal: null });
      saveState();
      renderReview();
      const descriptions = reviewPanel.querySelectorAll('[data-line-field="description"]');
      descriptions[descriptions.length - 1]?.focus();
    }
    async function copyText(text) {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
      }
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      Object.assign(textarea.style, { position: "fixed", left: "-9999px", top: "0" });
      document.body.append(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      textarea.remove();
      if (!copied) throw new Error("Clipboard access is unavailable in this browser.");
    }
    function buildCopyTemplate(invoice, type) {
      const reasons = invoice.checks?.length
        ? invoice.checks.map(check => `- ${check.title}: ${check.message}`).join("\n")
        : "- No automated flags were detected.";
      const total = formatMoney(invoice.total) || "not provided";
      if (type === "supplier") {
        return `Subject: Invoice correction requested — ${invoice.invoiceNumber || "invoice number missing"}\n\nHello ${invoice.vendor || "Supplier"},\n\nPlease review invoice ${invoice.invoiceNumber || "(number missing)"} for ${total}. Our review found:\n${reasons}\n\nPlease send a corrected invoice or supporting documentation so we can continue processing.\n\nThank you,\nCity Council Accounts Payable`;
      }
      return `AP REVIEW ESCALATION\nVendor: ${invoice.vendor || "Not identified"}\nInvoice #: ${invoice.invoiceNumber || "Not provided"}\nTotal: ${total}\nStatus: ${invoice.status}\nFlag reasons:\n${reasons}\n\nPlease review against the original invoice before payment.`;
    }
    function openCallModal(invoice = getCurrentInvoice() || state.activeInvoices[0] || state.archivedInvoices[0] || null) {
      state.modalInvoiceId = invoice?.id ?? null;
      const values = {
        Vendor: invoice?.vendor || "No invoice selected",
        "Invoice #": invoice?.invoiceNumber || "—",
        Total: formatMoney(invoice?.total) || "—",
        "Flag Reason": invoice?.checks?.length ? invoice.checks.map(check => check.title).join("; ") : "No automated flags"
      };
      const rows = modal.querySelectorAll(".selected-invoice dl div");
      rows.forEach(row => {
        const label = row.querySelector("dt")?.textContent.trim();
        const value = row.querySelector("dd");
        if (value && label in values) value.textContent = values[label];
      });
      modal.hidden = false;
      modal.querySelector("[data-close-call-modal]")?.focus();
    }
    function closeCallModal() {
      modal.hidden = true;
    }
    function logCall() {
      const invoice = allKnownInvoices().find(item => item.id === state.modalInvoiceId);
      if (invoice) setInvoiceStatus(invoice, STATUS.hold, "Call with Fraud / AP Lead logged");
      closeCallModal();
    }
    function csvCell(value) {
      let text = String(value ?? "");
      if (/^[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    }
    function exportWeeklySummary() {
      const headings = ["Status", "Vendor", "Invoice #", "Invoice Date", "Due Date", "PO #", "Total", "Flag Reasons"];
      const rows = state.activeInvoices.map(invoice => [
        invoice.status,
        invoice.vendor,
        invoice.invoiceNumber,
        invoice.invoiceDate,
        invoice.dueDate,
        invoice.poNumber,
        invoice.total === null || invoice.total === undefined ? "" : Number(invoice.total).toFixed(2),
        invoice.checks?.map(check => `${check.title}: ${check.message}`).join("; ") || "No issues detected"
      ]);
      const content = [headings, ...rows].map(row => row.map(csvCell).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `invoicecheck-weekly-summary-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);
      showToast("Weekly invoice summary exported as CSV.");
    }
    function approveAllSafe() {
      const safe = state.activeInvoices.filter(invoice => invoice.status === STATUS.safe && invoice.checks.length === 0);
      if (!safe.length) {
        showToast("There are no safe invoices to approve.", true);
        return;
      }
      for (const invoice of safe) {
        invoice.status = STATUS.approved;
        addTimelineEntry(invoice, "Approved by AP clerk (Approve All Safe)");
      }
      saveState();
      renderQueue();
      showToast(`${safe.length} safe invoice${safe.length === 1 ? "" : "s"} approved.`);
    }
    async function processUploadedFiles(fileList) {
      const files = [...fileList];
      if (!files.length) return;

      const singleMode = document.querySelector("#mode-single")?.checked ?? true;
      const selectedFiles = singleMode ? files.slice(0, 1) : files;
      const accepted = selectedFiles.filter(file => {
        const name = file.name.toLowerCase();
        return ["application/pdf", "image/png", "image/jpeg"].includes(file.type)
          || /\.(pdf|png|jpe?g)$/i.test(name);
      });

      if (accepted.length !== selectedFiles.length) {
        showToast("Only PDF, PNG, and JPG invoice files are accepted.", true);
      }

      const newInvoices = [];
      for (const file of accepted) {
        try {
          showToast(`Reading ${file.name}…`);
          const fileHash = await computeFileHash(file);
          const previewUrl = URL.createObjectURL(file);
          const invoice = {
            id: `upload-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`,
            vendor: "",
            invoiceNumber: "",
            invoiceDate: "",
            dueDate: "",
            poNumber: "",
            bankAccount: "",
            lineItems: [],
            subtotal: null,
            tax: null,
            total: null,
            fileName: file.name,
            mimeType: file.type || (/\.pdf$/i.test(file.name) ? "application/pdf" : "image/jpeg"),
            fileHash,
            previewUrl,
            receivedAt: new Date().toISOString(),
            status: STATUS.review,
            flagReason: "",
            checks: [],
            timeline: [{ text: "Invoice received", kind: "normal", at: new Date().toISOString() }],
            resolutions: {}
          };

          const extractedText = await recognizeInvoiceFile(file);
          const extracted = parseExtractedInvoice(extractedText);
          Object.assign(invoice, {
            vendor: extracted.vendor || "",
            invoiceNumber: extracted.invoiceNumber || "",
            invoiceDate: extracted.invoiceDate || "",
            dueDate: extracted.dueDate || "",
            poNumber: extracted.poNumber || "",
            bankAccount: extracted.bankAccount || "",
            lineItems: extracted.lineItems || [],
            subtotal: extracted.subtotal,
            tax: extracted.tax,
            total: extracted.total
          });

          updateChecks(invoice, true, [...state.activeInvoices, ...newInvoices]);
          invoice.timeline.push({
            text: `OCR extraction complete${extractedText.trim() ? "" : " · no text detected"}`,
            kind: "normal",
            at: new Date().toISOString()
          });
          newInvoices.push(invoice);
        } catch (error) {
          showToast(`Could not process ${file.name}: ${error.message}`, true);
        }
      }

      if (!newInvoices.length) return;
      state.activeInvoices.push(...newInvoices);
      updateAllChecks();
      saveState();
      renderQueue();

      state.selectedId = newInvoices[0].id;
      renderReview();
      if (reviewPanel.hidden) reviewPanel.hidden = false;
      reviewPanel.scrollIntoView({ behavior: "smooth" });
      showToast(`${newInvoices.length} invoice${newInvoices.length === 1 ? "" : "s"} uploaded and extracted.`);
      uploadInput.value = "";
    }

    uploadInput.addEventListener("change", () => { void processUploadedFiles(uploadInput.files); });
    uploadZone.addEventListener("dragover", event => {
      event.preventDefault();
      uploadZone.classList.add("is-dragging");
    });
    uploadZone.addEventListener("dragleave", event => {
      if (!uploadZone.contains(event.relatedTarget)) uploadZone.classList.remove("is-dragging");
    });
    uploadZone.addEventListener("drop", event => {
      event.preventDefault();
      uploadZone.classList.remove("is-dragging");
      void processUploadedFiles(event.dataTransfer?.files || []);
    });

    function selectInvoice(invoiceId) {
      const invoice = allKnownInvoices().find(item => item.id === invoiceId);
      if (!invoice) return;
      state.selectedId = invoice.id;
      renderReview();
      reviewPanel.hidden = false;
      reviewPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    tableBody.addEventListener("click", event => {
      const row = event.target.closest("tr[data-invoice-id]");
      if (!row || !tableBody.contains(row)) return;
      const reviewButton = event.target.closest("[data-review-invoice]");
      selectInvoice(reviewButton?.dataset.reviewInvoice || row.dataset.invoiceId);
    });

    tableBody.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const row = event.target.closest("tr[data-invoice-id]");
      if (!row || !tableBody.contains(row)) return;
      event.preventDefault();
      selectInvoice(row.dataset.invoiceId);
    });

    filterButtons.forEach((button, index) => {
      button.addEventListener("click", () => {
        state.filter = button.dataset.filter || FILTERS[index] || "All";
        renderQueue();
      });
    });

    try {
      state.activeInvoices = loadActiveInvoices();
      state.archivedInvoices = loadArchivedInvoices();
    } catch (error) {
      showToast(`Could not load saved invoices: ${error.message}`, true);
      state.activeInvoices = [];
      state.archivedInvoices = [];
    }
    if (!state.activeInvoices.length && !state.archivedInvoices.length) {
      state.activeInvoices = getSampleInvoices();
    }
    updateAllChecks();
    renderQueue();

    return { state, renderQueue, exportWeeklySummary };
  })();
  globalThis.InvoiceCheckUI = ui;
}