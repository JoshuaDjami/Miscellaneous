# Security & Privacy Policy: The First Hangout 2027

*Last reviewed: 14 December 2026*

This document explains what personal data the invitation page collects, why, how it is protected, how long it is kept, and how guests can exercise their rights. It also covers the security policy for the code in this folder.

> **Ringkasan (Bahasa Indonesia):** Halaman ini hanya mengumpulkan nama, jawaban "mau jadi apa di 2027", bawaan potluck, jumlah porsi, dan pesan privat opsional, **hanya untuk mengatur acara**. Nama, jawaban 2027, dan bawaan ditampilkan ke tamu lain setelah kamu menyetujuinya; pesan privat hanya dibaca host. Data disimpan di Google Sheets milik host dan **dihapus paling lambat 31 Januari 2027**. Kamu bisa mengubah atau menghapus RSVP-mu kapan saja dari perangkat yang sama, atau minta host lewat grup.

> **Not legal advice.** This policy is a good-faith effort to follow Indonesian data protection law for a small private event. For a commercial or large-scale use of this code, consult a qualified Indonesian lawyer.

---

## 1. Legal framework (Indonesia)

| Regulation | Relevance |
|---|---|
| **UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)**, fully in force since 17 October 2024 | Main personal data protection law: processing principles, legal bases, data subject rights, controller obligations, breach notification. |
| **UU No. 11 Tahun 2008 tentang Informasi dan Transaksi Elektronik (UU ITE)**, as amended by UU No. 19 Tahun 2016 and UU No. 1 Tahun 2024 | Art. 26: use of personal data through electronic media requires the person's consent. Also prohibits unauthorised access to electronic systems. |
| **PP No. 71 Tahun 2019 tentang Penyelenggaraan Sistem dan Transaksi Elektronik (PP PSTE)** | Obligations for operators of electronic systems: reliability, security, and protection of personal data. |

**Applicability.** UU PDP Art. 2(2) excludes processing by individuals *in the course of personal or household activities*. A private invitation for a group of friends most likely falls under this exemption. **We apply the UU PDP principles anyway** as best practice, because the page is reachable on the public internet and guests deserve the same protection.

**Roles.**
- **Data controller (*Pengendali Data Pribadi*):** the event host, who owns the Google Sheet and the GitHub repository.
- **Processors / service providers (*Prosesor Data Pribadi*):** Google (Sheets, Apps Script, Fonts) and GitHub (Pages hosting).

## 2. Data inventory

| Data | Required? | Purpose | Who can see it | UU PDP category |
|---|---|---|---|---|
| Name | Yes | Identify the RSVP, show who is coming | Anyone with the page link | General (*umum*) |
| "What do you want to be in 2027?" | No | Party ice-breaker, shown on the wish wall | Anyone with the page link | General |
| Potluck category, item, portions | Category and item: yes | Coordinate food and avoid duplicates | Anyone with the page link | General |
| Private note to host | No | Logistics, e.g. arriving late or **food allergies** | **Host only**, never returned by the public endpoint | Allergy information is **health data**, a *specific* category (Art. 4(2)) |
| Consent flag | Yes | Record of consent (Art. 20 & 22) | Host only | — |
| Timestamp | Automatic | Record keeping | Host only | — |
| Edit-token hash (SHA-256) | Automatic | Lets a guest edit or delete only their own RSVP | Host only; the raw token stays in the guest's browser | — |

**Not collected:** email addresses, phone numbers, addresses, location, IP addresses (by us), cookies, analytics or tracking of any kind.

**Stored in the guest's own browser (`localStorage`):** their last RSVP (to pre-fill the form), the random edit token, and the Jeopardy scoreboard. Clearing browser data removes it.

## 3. How the UU PDP principles are applied (Art. 16)

| Principle | Implementation |
|---|---|
| **Lawful basis & consent** (Art. 20(2)(a), 22) | A required, unticked-by-default checkbox asks for explicit consent before anything is saved. The server rejects submissions without it (`CONSENT_REQUIRED`). |
| **Transparency** (Art. 21) | A notice next to the checkbox states what is collected, why, who sees it, where it is stored, how long, and the guest's rights. It links to this document. |
| **Purpose limitation** | Data is used only to organise this event. It is not sold, shared or reused for anything else. |
| **Data minimisation** | Only the fields above. Contact details are not collected; coordination happens in the existing group chat. |
| **Accuracy** | Guests can update their RSVP at any time from the same device. |
| **Security** | See [section 6](#6-technical-security-controls). |
| **Specific (health) data** | The note field is optional, labelled as private, and never displayed or returned publicly. It is used only to prepare safe food. |
| **Storage limitation** | Deleted by **31 January 2027** (see [section 5](#5-retention-and-deletion)). |

## 4. Guests' rights (UU PDP Art. 5–13)

| Right | How to exercise it |
|---|---|
| Information about the processing (Art. 5) | This document and the notice on the page. |
| Correct or update data (Art. 6) | Re-submit the RSVP form from the same device. |
| Access and get a copy (Art. 7) | Ask the host in the group chat; they will send your row. |
| **Delete data / stop processing** (Art. 8) | Click **"Hapus RSVP saya"** on the page (same device), or ask the host. |
| Withdraw consent (Art. 9) | Same as deletion. |
| Object, restrict or claim damages (Art. 10–12) | Contact the host. |

**Response time:** the host aims to act within **3 × 24 hours**, in line with the time limits UU PDP sets for controllers (e.g. Art. 32–33). If a guest lost access to the device they used, the host can delete or edit the row directly in the sheet.

## 5. Retention and deletion

- **Retention period:** until **31 January 2027** (about four weeks after the event, to settle leftovers and photos).
- **How:** the host runs `purgeAfterEvent()` in the Apps Script editor, which deletes all RSVP rows. To automate it: Apps Script → *Triggers* → *Add trigger* → function `purgeAfterEvent`, event source *Time-driven*, *Specific date and time* → `2027-01-31 23:00`.
- **Google Sheets version history** keeps old versions of the sheet. For complete erasure, delete the whole spreadsheet (and empty it from Google Drive's trash) rather than only the rows.
- Afterwards, **archive the Apps Script deployment** so the endpoint stops accepting new data.
- Data in guests' browsers stays until they clear site data.

## 6. Technical security controls

**Server side (`Code.gs`)**
- **Public reads are minimal:** `GET` returns only name, 2027 answer, category, item and portions of guests who consented. Private notes, timestamps, consent flags and token hashes are never returned.
- **Ownership of RSVPs:** each browser generates a random 128-bit token. Only its SHA-256 hash is stored. An existing RSVP can only be updated or deleted with the matching token (`NAME_TAKEN` otherwise), which prevents guests from overwriting each other.
- **Input validation:** lengths are capped; control characters stripped; category must be one of the known values; portions must be 1–99.
- **Formula-injection protection:** values starting with `=`, `+`, `-` or `@` are stored as text so they cannot run as spreadsheet formulas.
- **Abuse limits:** a hidden honeypot field silently drops bot submissions; the sheet accepts at most 100 RSVPs (updating an existing RSVP still works when full); a script lock prevents concurrent write conflicts.
- **No error details leak:** clients get short error codes; details go to the Apps Script log.

**Client side (`index.html`)**
- All guest-supplied text is HTML-escaped before rendering (no XSS through names or items).
- **Content-Security-Policy** (meta tag): scripts only from the page itself; network requests only to `script.google.com` / `script.googleusercontent.com`; fonts only from Google Fonts; no plugins, no external forms, no `<base>` hijacking.
- `Referrer-Policy: no-referrer`, so the page URL is not sent to third parties.
- No cookies, analytics, trackers or third-party scripts.
- Served only over HTTPS by GitHub Pages.

**Accounts and repository**
- The spreadsheet is shared with the host only. It is **not** "anyone with the link".
- No secrets are committed: the spreadsheet ID, Google credentials and the Jeopardy password are not in this repository. The Apps Script URL is public by design; it only exposes the minimal data above.
- Host accounts (Google, GitHub) must use **two-factor authentication**.
- Only the host has edit access to the Apps Script project and the repository.

## 7. Known limitations

Being honest about what this setup does **not** protect against:

- **Anyone with the page link can see** names, 2027 answers and potluck items. That is the purpose of the board and guests consent to it, but do not share the link outside the invited group.
- **Anyone who finds the Apps Script URL can submit an RSVP.** Spam is limited (honeypot, row cap, input validation) but not impossible. The host should glance at the sheet before the event.
- **The Jeopardy password is light protection.** The questions are encrypted with the password in the browser so they are not readable in the page source. A determined person could still guess or brute-force it. That is acceptable because the questions are not sensitive. Never use this mechanism for real secrets.
- **The edit token lives in one browser.** A guest who switches device or clears their browser data cannot edit their RSVP themselves; the host can do it for them.
- **Cross-border storage (UU PDP Art. 56).** Google and GitHub may store data on servers outside Indonesia. Both maintain security and privacy commitments for their services; guests are informed of this in the notice.
- **Service-provider logs.** GitHub Pages, Google Fonts and Google Apps Script receive visitors' IP addresses and browser details as part of normal operation, under their own privacy policies. We do not access or collect these.

## 8. Incident response

If personal data is exposed (for example, the sheet was shared publicly by mistake, or someone gained access to the host's account):

1. **Contain:** restrict sharing on the sheet, change passwords, revoke sessions, and archive the Apps Script deployment. Create a new deployment, which gives a new URL, and update `index.html`.
2. **Assess:** what data, whose, and since when.
3. **Notify:** tell the affected guests promptly, **within 3 × 24 hours** as UU PDP Art. 46 requires of controllers. Say what happened, what data was involved, and what was done. If the household exemption does not apply, also notify the authority designated under UU PDP.
4. **Clean up:** delete any exposed copies, and review this document and the code.

## 9. Reporting a vulnerability

Found a security or privacy problem in this page or `Code.gs`?

- Please report it **privately** to the repository owner via GitHub ([@JoshuaDjami](https://github.com/JoshuaDjami)), or through *Security → Report a vulnerability* on the repository if private reporting is enabled.
- **Do not** open a public issue containing personal data or exploit details.
- We aim to acknowledge reports within **3 days** and to fix confirmed issues before the event date.

**Supported version:** only the version currently live on GitHub Pages and the currently deployed Apps Script are maintained.

## 10. Changes to this policy

Material changes, such as new fields or a longer retention period, will be announced in the group chat before they take effect, and the "Last reviewed" date above will be updated.
