# The Invoice That Almost Got Paid: Vaidvi

## The problem, in my words
A city council's accounts payable team receives hundreds of supplier invoices every week as PDFs and scans. When clerks retype everything by hand at high volume, tiny mistakes slip through—like last month, when an invoice got paid twice.

I focused on **real-world usage over building a fancy UI/UX screen**. Instead of starting with visuals, I thought strictly from an operations manager's and clerk's point of view—how they handle pressure, spot problems fast, and act on them without wasting clicks.

## Questions I asked (and the answers), and questions I'd still ask
**What I explored:**
- *How do double payments happen?* Reminder/duplicate copies (`-R`), small typos in invoice numbers, or the same file uploaded twice.
- *What should be checked before paying?* Exact/near duplicates, line-item math, missing fields (especially PO numbers), unusual dates, and bank account changes.

**What I'd still ask the council:**
1. What is the real mix of digital PDFs vs. low-quality phone scans?
2. Can this connect to your real approved vendor list and PO system?
3. Above what dollar amount should a manager always review an invoice?
4. Who are the real Fraud / AP Lead escalation contacts?

## Assumptions I made
- **Zero-backend setup:** Runs completely client-side in HTML, CSS, and JavaScript using `localStorage` so it hosts free on GitHub Pages.
- **Seeded vendor list:** Uses a small sample approved vendor master list to demonstrate bank account change detection.
- **Placeholder contact:** Uses `Ext. 4120` as a placeholder for the **Call Fraud / AP Lead** card.
- **Client-side OCR:** Uses **PDF.js** + **Tesseract.js** directly in the browser so anyone can test real uploads without API keys.

## What I built and how to run it
*(All workflow features, layout choices, and triage logic below are strictly **my own thinking—designed from scratch with no AI**, prioritizing practical daily usage over a fancy screen.)*

- **Single vs. Batch Upload toggle — why:** An operations manager or clerk doesn't always work the same way. Sometimes they need to check one urgent invoice immediately; other times they have a whole batch to upload at once.
- **All status filters with live counts — why:** A manager needs a complete overview of how many invoices are sitting in every stage at a glance. Every filter (`All`, `Needs Human Look`, `AI Checked — Safe`, `Approved by Human`, `On Hold / Escalated`, `Paid / Closed`, `Archive`) is included and live-counted, with **Needs Human Look** pinned at the top so risky items never get buried.
- **Quick Resolution actions right below the alert — why:** When a clerk spots an alert, they shouldn't have to scroll through the whole page or jump between tabs to deal with it. Placing **Approve (Human)**, **Put On Hold / Escalate**, **Mark Paid / Closed**, **Copy Escalation Note**, **Copy Correction Request**, and the **Call Fraud / AP Lead** button right below the flag lets them resolve or escalate immediately.
- **6 automated checks:** Exact duplicate (`SHA-256`), near-duplicate content, math error (`$0.01` tolerance), missing fields, date anomalies, and bank account mismatch.
- **Split-screen review:** Original PDF/scan on the left, editable fields on the right, with live re-checking and guided resolution checkboxes.
- **Archive, CSV export & Audit Timeline:** **Start New Week** moves finished items to **Archive** (keeping duplicate hashes saved if an old invoice comes back or a dispute happens later), **Export CSV** gives a weekly record for disputes, and every action is logged in a timestamped timeline.

**How to run:**
1. Open `index.html` in any browser (or visit the live GitHub Pages link: `<[https://sirisha-mudari.github.io/invoice-check/](https://sirisha-mudari.github.io/invoice-check/)>`).
2. Click **`Load 6 Sample Invoices`** to explore, or drag and drop your own PDF/PNG/JPG files.

## How I checked it works
| Test Case | Expected | Result |
| :--- | :--- | :--- |
| Clean invoice (`INV-2026-9051` / `0412`) | `AI Checked — Safe` | Passed math, date, and duplicate checks. |
| Exact duplicate file | `Needs Human Look` | Caught by `SHA-256` hash. |
| Near-duplicate / bank change | `Needs Human Look` | Flagged and shown side-by-side. |
| Math error | `Needs Human Look` | Flagged; editing the total cleared it live. |
| Missing PO / bad date | `Needs Human Look` | Flagged missing field and date issue. |
| Blurry / incomplete scan | `Needs Human Look` | Flagged for manual review. |

*Known limit:* Messy or heavily formatted scans can still trip up client-side OCR, which is why the original file stays pinned next to the editable fields.

## How I used AI tools
All product thinking, feature design, and workflow ideas were **my own (no AI)**—focused on solving the real user's day-to-day workflow rather than chasing a flashy UI. I used **Gemini** to learn real-world AP invoice basics and brainstorm, and **GitHub Copilot** in VS Code strictly as a coding assistant to help implement `index.html`, `styles.css`, and `app.js` (with PDF.js + Tesseract.js). I tested the app myself in the browser and verified all cases above. *(Chat transcript attached separately.)*

## What I'd do next with more time
- Add a real backend database with user logins and clerk IDs in the audit log.
- Upgrade OCR/regex parsing to a Vision LLM for messy or handwritten invoices.
- Add true 3-way matching against Purchase Orders (POs) and Goods Receipt Notes (GRNs).


## Demo: `<https://drive.google.com/file/d/1_F8FYAzjCZ2kGkHruZwjbfnvSf2GkThR/view?usp=sharing>`

## Ai chat : https://share.gemini.google/WXtiQSO0nEdr
