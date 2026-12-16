# RSVP Google Sheet + Email Setup Guide

Your wedding site is already wired to send each RSVP (including guest name, mobile number, attendance status, numeric guest count, and optional message) to Google Sheets and trigger an email notification. Complete these one-time steps (~3 minutes):

## Step 1: Create the Google Sheet & Apps Script
1. Go to [Google Sheets](https://sheets.google.com) and create a new spreadsheet (e.g., **Kevin & Eldin Wedding RSVPs**).
2. In the top menu, click **Extensions → Apps Script**.
3. Delete any starter code in `Code.gs`, then copy & paste the entire contents of `google-apps-script.gs`.
4. Near the top of `Code.gs`, replace `"your-email@gmail.com"` in:
   ```js
   const NOTIFY_EMAIL = "your-email@gmail.com";
   ```
   with your email address (you can comma-separate multiple emails, e.g. `"kevin@gmail.com, eldin@gmail.com"`).
5. Press **Ctrl+S** to save.

## Step 2: Deploy as a Web App
1. Click **Deploy → New deployment**.
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Set:
   - **Description:** `Wedding RSVP Collector`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **Deploy**, then click **Authorize access** and grant Google Sheets & Gmail/Mail permissions for your account.
5. Copy the generated **Web app URL** (it starts with `https://script.google.com/macros/s/.../exec`).

## Step 3: Connect It to Your Website
1. Open `script.js`.
2. Replace:
   ```js
   const GOOGLE_SCRIPT_URL = "PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE";
   ```
   with your copied Web app URL.
3. Save `script.js` and test submitting an RSVP — you will see:
   - A new row added to the **RSVPs** tab (with numeric `People (Numeric)` column).
   - Live totals updated automatically in the **Summary** tab (`Total Confirmed People Attending`, confirmed count, declined count).
   - An instant email notification with the guest details, running headcount, and link to the sheet.
