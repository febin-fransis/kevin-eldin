/**
 * Kevin & Eldin Wedding RSVP — Google Sheets + Email Notification Script
 *
 * Setup:
 * 1. Open Google Sheets -> Extensions -> Apps Script.
 * 2. Paste this entire file into Code.gs (replacing any default code).
 * 3. Replace NOTIFY_EMAIL below with your email address(es).
 * 4. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Copy the Web App URL and paste it into GOOGLE_SCRIPT_URL in script.js.
 */

const NOTIFY_EMAIL = "your-email@gmail.com"; // Separate multiple emails with commas, e.g. "kevin@gmail.com, eldin@gmail.com"
const SHEET_NAME = "RSVPs";
const SUMMARY_SHEET_NAME = "Summary";

function doGet() {
  return ContentService.createTextOutput(
    JSON.stringify({ status: "ok", message: "Kevin & Eldin RSVP endpoint is active." })
  ).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : "{}";
    const data = JSON.parse(raw);

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateRsvpSheet_(ss);
    const summarySheet = getOrCreateSummarySheet_(ss);

    const timestamp = Utilities.formatDate(
      new Date(),
      "Asia/Kolkata",
      "yyyy-MM-dd HH:mm:ss"
    );

    const guestName = String(data.guestName || "").trim();
    const guestPhone = String(data.guestPhone || "").trim();
    const attendStatus = String(data.attendStatus || "").trim();
    const guestCount = String(data.guestCount || "").trim();
    const guestCountNum = Number(data.guestCountNum) || 0;
    const guestMessage = String(data.guestMessage || "").trim();

    sheet.appendRow([
      timestamp,
      guestName,
      "'" + guestPhone, // Keep leading zeroes / '+' intact
      attendStatus,
      guestCount,
      guestCountNum,
      guestMessage
    ]);

    const totals = computeTotals_(sheet);
    updateSummarySheet_(summarySheet, totals);

    if (NOTIFY_EMAIL && NOTIFY_EMAIL !== "your-email@gmail.com") {
      sendEmailNotification_({
        timestamp,
        guestName,
        guestPhone,
        attendStatus,
        guestCount,
        guestCountNum,
        guestMessage,
        totals,
        sheetUrl: ss.getUrl()
      });
    }

    return ContentService.createTextOutput(
      JSON.stringify({ status: "success", totals })
    ).setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ status: "error", message: String(err) })
    ).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function getOrCreateRsvpSheet_(ss) {
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    const headers = [
      "Submitted At (IST)",
      "Full Name",
      "Mobile Number",
      "Attendance",
      "Guest Count",
      "People (Numeric)",
      "Message"
    ];
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight("bold")
      .setBackground("#5F6F52")
      .setFontColor("#FFFFFF");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getOrCreateSummarySheet_(ss) {
  let sheet = ss.getSheetByName(SUMMARY_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SUMMARY_SHEET_NAME);
  }
  return sheet;
}

function computeTotals_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return {
      totalResponses: 0,
      confirmedResponses: 0,
      declinedResponses: 0,
      totalConfirmedPeople: 0
    };
  }

  const rows = sheet.getRange(2, 1, lastRow - 1, 7).getValues();
  let confirmedResponses = 0;
  let declinedResponses = 0;
  let totalConfirmedPeople = 0;

  rows.forEach((row) => {
    const status = String(row[3] || "");
    const people = Number(row[5]) || 0;
    if (status === "Joyfully Accepts") {
      confirmedResponses += 1;
      totalConfirmedPeople += people;
    } else if (status === "Regretfully Declines") {
      declinedResponses += 1;
    }
  });

  return {
    totalResponses: rows.length,
    confirmedResponses,
    declinedResponses,
    totalConfirmedPeople
  };
}

function updateSummarySheet_(summarySheet, totals) {
  summarySheet.clearContents();
  summarySheet.getRange(1, 1, 5, 2).setValues([
    ["Kevin & Eldin RSVP Summary", "Count"],
    ["Total Responses Received", totals.totalResponses],
    ["Confirmed Entries (Joyfully Accepts)", totals.confirmedResponses],
    ["Declined Entries (Regretfully Declines)", totals.declinedResponses],
    ["Total Confirmed People Attending", totals.totalConfirmedPeople]
  ]);
  summarySheet.getRange(1, 1, 1, 2)
    .setFontWeight("bold")
    .setBackground("#B38C5A")
    .setFontColor("#FFFFFF");
  summarySheet.getRange(5, 1, 1, 2).setFontWeight("bold");
}

function sendEmailNotification_(info) {
  const subject = `Wedding RSVP: ${info.guestName} — ${info.attendStatus} (${info.guestCount})`;

  const plainBody = [
    "New RSVP received for Kevin & Eldin's Wedding (25 January 2027)",
    "",
    `Name: ${info.guestName}`,
    `Mobile: ${info.guestPhone}`,
    `Attendance: ${info.attendStatus}`,
    `Number of People: ${info.guestCountNum} (${info.guestCount})`,
    `Message: ${info.guestMessage || "—"}`,
    `Submitted At (IST): ${info.timestamp}`,
    "",
    "--- Running Totals ---",
    `Total Confirmed People Attending: ${info.totals.totalConfirmedPeople}`,
    `Confirmed Entries: ${info.totals.confirmedResponses}`,
    `Declined Entries: ${info.totals.declinedResponses}`,
    `Total Responses: ${info.totals.totalResponses}`,
    "",
    `Open Google Sheet: ${info.sheetUrl}`
  ].join("\n");

  const htmlBody = `
    <div style="font-family: Georgia, serif; color: #3f3227; background: #faf5ee; padding: 20px; border-radius: 12px; border: 1px solid #e3d4c2; max-width: 560px;">
      <h2 style="margin-top: 0; color: #5f6f52;">New Wedding RSVP Received</h2>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
        <tr><td style="padding: 6px 0; font-weight: bold;">Guest Name:</td><td style="padding: 6px 0;">${escapeHtml_(info.guestName)}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Mobile Number:</td><td style="padding: 6px 0;">${escapeHtml_(info.guestPhone)}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Attendance:</td><td style="padding: 6px 0;">${escapeHtml_(info.attendStatus)}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Number of People:</td><td style="padding: 6px 0;">${info.guestCountNum} (${escapeHtml_(info.guestCount)})</td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Message:</td><td style="padding: 6px 0;">${escapeHtml_(info.guestMessage || "—")}</td></tr>
        <tr><td style="padding: 6px 0; font-weight: bold;">Submitted (IST):</td><td style="padding: 6px 0;">${escapeHtml_(info.timestamp)}</td></tr>
      </table>
      <div style="background: #f5ebe0; padding: 12px 16px; border-radius: 8px; margin-bottom: 16px;">
        <strong>Running RSVP Summary</strong><br />
        Total Confirmed People Attending: <strong>${info.totals.totalConfirmedPeople}</strong><br />
        Confirmed Entries: ${info.totals.confirmedResponses} &bull; Declined: ${info.totals.declinedResponses} &bull; Total Responses: ${info.totals.totalResponses}
      </div>
      <a href="${info.sheetUrl}" style="display: inline-block; background: #5f6f52; color: #ffffff; text-decoration: none; padding: 10px 18px; border-radius: 999px; font-family: Arial, sans-serif; font-size: 13px;">
        View Full Google Sheet
      </a>
    </div>
  `;

  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    subject,
    body: plainBody,
    htmlBody
  });
}

function escapeHtml_(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
