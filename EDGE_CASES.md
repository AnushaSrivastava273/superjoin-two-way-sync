# Edge Case Handling & Documentation

The SuperJoin Sync system is designed to handle complex production scenarios. Below is a detailed list of handled edge cases.

### 1. Infinite Loop Prevention
- **Problem**: DB update triggers Sheet update -> Sheet update triggers Webhook -> Webhook updates DB -> DB update triggers Sheet update...
- **Solution**: We use a `sync_metadata` table with a `last_sync_source` flag. If a record was just updated by the 'SHEET' source, the DB-to-Sheet poller skips it for one cycle, breaking the loop.

### 2. Simultaneous Edits (Race Conditions)
- **Problem**: Both DB and Sheet are edited at the exact same time.
- **Solution**: The system uses **Checksum-based validation**. Before applying an update, it verifies if the content actually differs from the last known state. In case of absolute simultaneous writes, the last server-side process to commit wins (standard eventual consistency).

### 3. Google API Rate Limits
- **Problem**: Google Sheets API allows ~100 requests per 100 seconds.
- **Solution**: 
    - The `SyncEngine` uses "Batch Updates" when possible.
    - Polling interval is configurable (default 30s) to stay well within limits.
    - Implementation plan for high-scale: queue updates and flush in batches.

### 4. Schema Changes
- **Problem**: User adds a column to MySQL or Sheet.
- **Solution**: The `SyncEngine` is designed to be mapping-aware. Currently, it targets specific columns (`name`, `quantity`, `price`). To handle dynamic schemas, the engine can be extended to read headers from the Sheet and map them dynamically to table columns based on name matching.

### 5. Deleted Rows
- **Problem**: A row is deleted in MySQL.
- **Solution**: Currently, the system syncs updates and additions. For deletions, a "Soft Delete" flag in MySQL is recommended. The sync engine can then be instructed to clear the corresponding row in the Sheet or mark it as "Deleted".

### 6. Network Failures & Retries
- **Problem**: Backend is down when Sheet webhook fires.
- **Solution**: 
    - **Polling Fallback**: If the webhook fails, the periodic 30s DB-to-Sheet sync will eventually catch up and ensure the Sheet is updated.
    - **Apps Script Execution Logs**: Apps Script automatically logs failed triggers for audit.

### 7. Duplicate Events
- **Problem**: Apps Script triggers twice for one edit.
- **Solution**: Checksums ensure that if the second event contains the same data, no actual DB write occurs (Idempotency).
