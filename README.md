# SuperJoin 2-Way Live Sync
A production-grade, real-time synchronization system between Google Sheets and MySQL.

## 🚀 Overview
This system enables seamless 2-way data flow between a MySQL database and a Google Sheet. It handles change detection, conflict resolution, and loop prevention out of the box.

### Key Features
- **Real-time Sync**: Changes in Google Sheets are pushed via webhooks.
- **Polling Fallback**: Backend periodically checks MySQL for changes.
- **Loop Prevention**: Uses metadata tracking to ensure updates don't trigger recursive sync cycles.
- **Conflict Resolution**: Checksum-based diffing to identify actual data changes.
- **Schema Agnostic**: Designed to map any MySQL table to a Sheet structure.

---

## 🏗️ Architecture
```ascii
[ Google Sheet ] <----(Webhook)---- [ Express Backend ] <----(Polling)----> [ MySQL DB ]
      ^                                     |                                   ^
      |                                     |                                   |
      +------------(REST API)---------------+-----------------------------------+
                                            |
                                    [ React Dashboard ]
```

### Data Flow
1. **MySQL → Sheets**:
   - Backend polls `inventory` table.
   - Computes checksum of records.
   - Compares with `sync_metadata`.
   - If changed, updates Google Sheet via API.
   - Prevents loop by marking `last_sync_source = 'DB'`.

2. **Sheets → MySQL**:
   - Google Apps Script `onEdit` trigger fires.
   - Sends payload to backend `/webhook`.
   - Backend scans sheet for updates.
   - Updates MySQL and marks `last_sync_source = 'SHEET'`.

---

## 🛠️ Setup Instructions

### 1. MySQL Setup
- Run the SQL in `backend/schema.sql`.
- Ensure your DB is accessible from the backend.

### 2. Google Cloud Setup
1. Create a project in [Google Cloud Console](https://console.cloud.google.com/).
2. Enable **Google Sheets API**.
3. Create a **Service Account**.
4. Download the JSON key file.
5. Create a new Google Sheet and **Share it** with the Service Account email.

### 3. Backend Configuration
- `cd backend`
- `cp .env.example .env`
- Fill in your DB credentials and Google Service Account details.
- `npm install`
- `npm run dev`

### 4. Google Apps Script Setup
- Open your Sheet -> Extensions -> Apps Script.
- Copy content from `apps-script/code.gs`.
- Replace `BACKEND_URL` with your backend's public URL (use [ngrok](https://ngrok.com/) for local testing).
- Add an "On Edit" installable trigger for `onEditChange`.

### 5. Frontend Setup
- `cd frontend`
- `npm install`
- `npm run dev`
- View the dashboard at `http://localhost:5173`.

---

## 📈 Scalability Strategy
- **Worker Nodes**: Move sync logic to background workers (e.g., BullMQ) for high volume.
- **CDC**: Use MySQL Binary Logs (via Debezium/Kafka) instead of polling for sub-second lag.
- **Batching**: Group multiple sheet updates into a single API call to respect Google's rate limits (100 requests per 100 seconds).
- **Multi-tenancy**: Extend `sync_metadata` to include `spreadsheet_id` and `user_id`.
