/**
 * GOOGLE APPS SCRIPT FOR SUPERJOIN SYNC
 * 
 * Instructions:
 * 1. Open your Google Sheet.
 * 2. Go to Extensions > Apps Script.
 * 3. Paste this code.
 * 4. Replace BACKEND_URL with your publicly accessible backend URL (e.g., using ngrok).
 * 5. Set up an "On edit" installable trigger:
 *    - Click Triggers (clock icon) in the left sidebar.
 *    - Click "+ Add Trigger".
 *    - Choose "onEditChange" as the function to run.
 *    - Choose "On Edit" as the event type.
 */

const BACKEND_URL = 'https://YOUR_NGROK_URL.ngrok-free.app/webhook';

function onEditChange(e) {
  const sheet = e.source.getActiveSheet();
  const range = e.range;
  
  // Log the change
  console.log('Change detected in ' + sheet.getName() + ' range ' + range.getA1Notation());
  
  // Prepare payload
  const payload = {
    range: range.getA1Notation(),
    sheetName: sheet.getName(),
    value: range.getValue(),
    timestamp: new Date().toISOString()
  };
  
  const options = {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload),
    muteHttpExceptions: true
  };
  
  try {
    const response = UrlFetchApp.fetch(BACKEND_URL, options);
    console.log('Backend response: ' + response.getContentText());
  } catch (err) {
    console.error('Failed to notify backend: ' + err.toString());
  }
}

/**
 * Utility to sync the whole sheet manually if needed
 */
function manualSync() {
  const options = {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true
  };
  UrlFetchApp.fetch(BACKEND_URL, options);
}
