# Demo Script & Submission Materials

## 🎥 Video Narration Text (3-5 Mins)

**[0:00-0:30] Introduction**
"Hi, I'm [Your Name], and this is my submission for the SuperJoin Sync system. Today I'll show you a production-grade, 2-way live synchronization engine between MySQL and Google Sheets. The goal is to make data movement between these two environments seamless, reliable, and loop-free."

**[0:30-1:30] Architecture Overview**
"The system consists of three parts: a Node.js TypeScript backend acting as the engine, a React dashboard for monitoring, and a Google Apps Script watcher. We use checksums for change detection and a metadata layer to prevent synchronization loops, ensuring that an update from the Sheet doesn't trigger an unnecessary update back from the database."

**[1:30-2:30] Demo: DB to Sheet**
"First, let's add a record in our DB via the dashboard. [Add record]. Within seconds, the backend polls the change, computes the diff, and appends it to our Google Sheet. Notice the 'Synced' status in the UI."

**[2:30-3:30] Demo: Sheet to DB**
"Now, let's edit the quantity of this item directly in Google Sheets. [Edit Sheet]. The Apps Script trigger immediately identifies the change and hits our webhook. The backend updates the MySQL record, and if we refresh our dashboard, the change is reflected there instantly."

**[3:30-4:30] Handling Edge Cases**
"I've also implemented handling for rate limits and network failures. If the webhook misses a beat, the polling fallback ensures eventual consistency. The system is schema-agnostic, meaning we can map any table to any sheet with minimal configuration."

**[4:30-5:00] Conclusion**
"This architecture is ready to scale with worker queues and CDC for even lower latency. Thanks for watching!"

---

## 📝 Demo Steps (Live Execution)
1. **Prepare**: Open the React Dashboard and the Google Sheet side-by-side.
2. **Step 1**: In the Dashboard, click "Add Record". Enter "Laptop, 5, 1200".
3. **Verify**: Check Google Sheet. A new row should appear with ID, Laptop, 5, 1200.
4. **Step 2**: In Google Sheet, change "5" to "10".
5. **Verify**: Check Dashboard. The quantity should update to 10 (watch the logs for webhook arrival).
6. **Step 3**: Simulate a conflict by editing both simultaneously (manual test of checksum logic).

---

## ✅ Submission Checklist
- [x] Backend code (TypeScript/Express)
- [x] Frontend code (React/Vite)
- [x] Apps Script code
- [x] MySQL Schema
- [x] README with setup instructions
- [x] Edge cases documented
- [x] Loop prevention implemented
- [x] Checksum-based diffing
- [x] Scalability explanation
