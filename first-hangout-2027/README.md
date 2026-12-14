# The First Hangout 2027 ✶ online invitation

An interactive invitation for a New Year's potluck with friends on **2 January 2027 at Rea's**.

**Live page:** https://joshuadjami.github.io/Miscellaneous/first-hangout-2027/

## What the page does

| Section | What guests can do |
|---|---|
| Hero | Animated stop-motion version of the printed invitation, with a countdown. |
| RSVP | Enter their name, answer *"what do you want to be in 2027?"*, and say what they will bring to the potluck. They can update or delete their RSVP from the same device. |
| Rundown | Read the event timeline, which comes from the `Rundown` tab of the Google Sheet. |
| Potluck board | See who brings what, in which category, and which categories are still empty. A warning appears when someone is about to bring a duplicate. |
| Potluck rules | Flip eight "fortune cookies" to read the potluck etiquette. |
| Jeopardy | A password-protected *2026 WAS LAST WEEK!* game with a scoreboard, used during the party. The password is shared in person on the day and is not in this repository. |

## How it works

```
Guest's browser ──(static files)──> GitHub Pages: index.html
       │
       └──(HTTPS GET / POST, JSON)──> Google Apps Script web app (Code.gs)
                                           │
                                           └──> Google Sheet owned by the host
                                                 ├─ tab "RSVP"     (guest data)
                                                 └─ tab "Rundown"  (timeline)
```

- `index.html` is a single static file with no build step, no cookies and no analytics.
- `Code.gs` is the only code that touches the spreadsheet. Its public `GET` returns only data that guests agreed to show (name, 2027 answer, category, item, portions). Private notes, timestamps and edit-token hashes never leave the sheet.
- Each browser gets a random edit token, so a guest's RSVP can only be changed or deleted from the device that created it.

Privacy and security details, including how the page follows Indonesia's Personal Data Protection Law (UU PDP), are in **[SECURITY.md](SECURITY.md)**.

## Files

| File | Purpose |
|---|---|
| `index.html` | The whole invitation page: HTML, CSS and JavaScript. |
| `Code.gs` | Google Apps Script that connects the page to the Google Sheet. |
| `README.md` | This file. |
| `SECURITY.md` | Privacy policy, data protection measures and security policy. |

## Setup

### 1. Google Sheet + Apps Script

1. Open the spreadsheet → **Extensions → Apps Script**.
2. Replace the contents of `Code.gs` there with [`Code.gs`](Code.gs) from this folder and click **Save**.
3. **Deploy → New deployment → Web app**, with:
   - *Execute as:* **Me**
   - *Who has access:* **Anyone** (needed so guests can RSVP without a Google account)
4. Copy the **Web app URL** (ends in `/exec`).

The script creates the `RSVP` and `Rundown` tabs and their header rows when they are missing.

**When you change `Code.gs`:** use **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**. The URL stays the same. Creating a *new* deployment instead would give a new URL.

### 2. Configure the page

At the top of the `<script>` block in `index.html`:

```js
const CONFIG = {
  SCRIPT_URL: "https://script.google.com/macros/s/…/exec", // empty = demo mode
  EVENT_START: "2027-01-02T16:00:00+07:00"                 // countdown target (WIB)
};
```

When `SCRIPT_URL` is empty, the page runs in **demo mode**: RSVPs are kept only in that browser, and a yellow banner says so.

### 3. Publish

Upload `index.html` to this repository (folder `first-hangout-2027/`). GitHub Pages serves it at the live URL above within about a minute.

### Preview locally

```bash
python3 -m http.server 8427
```

Then open http://localhost:8427. Opening the file directly (`file://`) may block browser storage.

## Editing content

| What | Where |
|---|---|
| Rundown | The `Rundown` tab in the sheet. Columns are matched by their header names (e.g. *Mulai*, *Selesai*, *Acara*, *Keterangan*), so their order does not matter. No re-upload needed. |
| Location, dress code, texts | `index.html`, then re-upload. |
| Potluck rules | `RULES` array in `index.html`. |
| Potluck categories | `CATS` in `index.html` **and** `CATEGORIES` in `Code.gs`; they must match. |
| Jeopardy questions | Stored encrypted with the game password (`JBLOB` in `index.html`). Regenerate the blob with the encryption script kept **outside** this public repository; never commit the questions or the password in plain text. |

## Host checklist

**Before sharing the link**
- [ ] Delete any test rows from the `RSVP` tab.
- [ ] Redeploy `Code.gs` as a new version after every change.
- [ ] Spreadsheet sharing is restricted to the host (not "Anyone with the link").
- [ ] Two-factor authentication is on for the Google and GitHub accounts.

**After the event**
- [ ] By **31 January 2027**, run `purgeAfterEvent` in the Apps Script editor (or delete the spreadsheet). See [SECURITY.md › Retention](SECURITY.md#5-retention-and-deletion).
- [ ] Archive the Apps Script deployment (**Deploy → Manage deployments → Archive**) so the endpoint stops accepting data.
- [ ] Optionally replace the page with a "thanks for coming" version, or remove it.

## Credits

Visual design based on the printed *"dear besti-besti"* invitation. Jeopardy questions adapted from the host's own *2026 WAS LAST WEEK!* board.
