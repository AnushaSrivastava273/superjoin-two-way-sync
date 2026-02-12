import crypto from 'crypto';
import dotenv from 'dotenv';
import { pool, query } from './db';
import { appendSheetRow, getSheetData, updateSheetRow } from './googleSheets';

dotenv.config();

const SPREADSHEET_ID = process.env.SPREADSHEET_ID!;
const SHEET_NAME = process.env.SHEET_NAME || 'Sheet1';

export class SyncEngine {
    /**
     * Syncs MySQL changes to Google Sheets
     * Detects rows that were modified in DB since last sync
     */
    static async syncDbToSheets() {
        console.log('🔄 Syncing DB to Sheets...');

        // 1. Get all data from inventory table
        const [rows]: any = await pool.query('SELECT * FROM inventory');

        // 2. Get current sheet data to know where rows are
        const sheetData = await getSheetData(SPREADSHEET_ID, `${SHEET_NAME}!A:Z`) || [];
        const headers = sheetData[0] || [];

        for (const row of rows) {
            // Create a checksum to see if data actually changed
            const normRow = SyncEngine.normalizeRow({ name: row.name, quantity: row.quantity, price: row.price });
            const checksum = crypto.createHash('md5').update(JSON.stringify(normRow)).digest('hex');

            // Check metadata
            const [metadata]: any = await pool.query(
                'SELECT * FROM sync_metadata WHERE table_name = ? AND record_id = ?',
                ['inventory', row.id]
            );

            if (metadata.length > 0) {
                // If checksum changed and last source wasn't SHEET (to prevent loop)
                if (metadata[0].checksum !== checksum && metadata[0].last_sync_source !== 'SHEET') {
                    console.log(`📝 Updating row ${row.id} in Sheet...`);
                    const rowIndex = metadata[0].sheet_row_index;
                    if (rowIndex) {
                        await updateSheetRow(SPREADSHEET_ID, `${SHEET_NAME}!A${rowIndex}:D${rowIndex}`, [[row.id, row.name, row.quantity, row.price]]);
                    }

                    await query(
                        'UPDATE sync_metadata SET checksum = ?, last_synced_at = NOW(), last_sync_source = "DB" WHERE id = ?',
                        [checksum, metadata[0].id]
                    );
                } else if (metadata[0].last_sync_source === 'SHEET') {
                    // Reset source to DB after one cycle to allow future DB edits to sync
                    await query('UPDATE sync_metadata SET last_sync_source = "DB" WHERE id = ?', [metadata[0].id]);
                }
            } else {
                // Metadata missing. Check if this ID already exists in the Sheet to prevent duplication.
                // sheetData contains array of arrays. Column 0 is usually ID.
                let existingRowIndex = -1;
                for (let i = 1; i < sheetData.length; i++) { // Skip header
                    if (sheetData[i][0] == row.id) {
                        existingRowIndex = i + 1; // 1-based index
                        break;
                    }
                }

                if (existingRowIndex !== -1) {
                    console.log(`🔗 Linking existing Sheet row ${existingRowIndex} to DB row ${row.id}...`);
                    await query(
                        'INSERT INTO sync_metadata (table_name, record_id, sheet_row_index, checksum, last_sync_source) VALUES (?, ?, ?, ?, ?)',
                        ['inventory', row.id, existingRowIndex, checksum, 'DB']
                    );
                } else {
                    // New row in DB, append to sheet
                    console.log(`➕ Appending row ${row.id} to Sheet...`);
                    const nextRowIndex = sheetData.length + 1;
                    await appendSheetRow(SPREADSHEET_ID, `${SHEET_NAME}!A:D`, [[row.id, row.name, row.quantity, row.price]]);

                    await query(
                        'INSERT INTO sync_metadata (table_name, record_id, sheet_row_index, checksum, last_sync_source) VALUES (?, ?, ?, ?, ?)',
                        ['inventory', row.id, nextRowIndex, checksum, 'DB']
                    );
                }
            }
        }
    }

    /**
     * Syncs Google Sheets changes to MySQL
     * Usually triggered by a webhook from Apps Script
     */
    static async syncSheetsToDb() {
        console.log('🔄 Syncing Sheets to DB...');

        const sheetData = await getSheetData(SPREADSHEET_ID, `${SHEET_NAME}!A:Z`);
        if (!sheetData || sheetData.length <= 1) return;

        const rows = sheetData.slice(1); // Skip headers

        for (let i = 0; i < rows.length; i++) {
            const sheetRow = rows[i];
            const rowIndex = i + 2; // +1 for 0-index, +1 for header
            const [id, name, quantity, price] = sheetRow;

            if (!id) {
                // New row from Sheet (no ID yet)
                console.log(`➕ Creating new DB record from Sheet row ${rowIndex}...`);
                const [result]: any = await pool.query(
                    'INSERT INTO inventory (name, quantity, price) VALUES (?, ?, ?)',
                    [name, quantity, price]
                );
                const newId = result.insertId;

                // Update Sheet with the new ID
                await updateSheetRow(SPREADSHEET_ID, `${SHEET_NAME}!A${rowIndex}`, [[newId]]);

                // Create metadata
                const checksum = crypto.createHash('md5').update(JSON.stringify({ name, quantity, price })).digest('hex');
                await query(
                    'INSERT INTO sync_metadata (table_name, record_id, sheet_row_index, checksum, last_sync_source) VALUES (?, ?, ?, ?, ?)',
                    ['inventory', newId, rowIndex, checksum, 'SHEET']
                );
                continue;
            }

            // Normalize for checksum: parse numbers, trim strings
            const normRow = SyncEngine.normalizeRow({ name, quantity, price });
            const checksum = crypto.createHash('md5').update(JSON.stringify(normRow)).digest('hex');

            const [metadata]: any = await pool.query(
                'SELECT * FROM sync_metadata WHERE table_name = "inventory" AND record_id = ?',
                [id]
            );

            if (metadata.length > 0) {
                // Determine if data implies a change relative to what we LAST synced
                // stored checksum vs current sheet checksum
                if (metadata[0].checksum !== checksum) {
                    // Checksum changed. Determine direction.
                    if (metadata[0].last_sync_source === 'DB') {
                        // We last wrote this from DB.
                        // If the sheet value matches what we wrote, it's just the echo.
                        // But here checksums differ. 
                        // It could be a type mismatch (fixed by normalize) OR a user edit.
                        // Since we normalized, this MUST be a user edit (or the poll caught the sheet before it saved?).
                        // We'll assume user edit, BUT we grant one 'grace period' echo cycle usually.
                        // However, with polling + normalized checksums, mismatch = REAL CHANGE.
                        // So we should update DB.
                        console.log(`📝 Detected Change in Sheet for Row ${id}: Updating DB...`);
                        await query(
                            'UPDATE inventory SET name = ?, quantity = ?, price = ? WHERE id = ?',
                            [name, quantity, price, id]
                        );
                        await query(
                            'UPDATE sync_metadata SET checksum = ?, last_synced_at = NOW(), last_sync_source = "SHEET", sheet_row_index = ? WHERE id = ?',
                            [checksum, rowIndex, metadata[0].id]
                        );
                    } else {
                        // Last source was already SHEET, or other. Update DB.
                        console.log(`📝 Updating DB record ${id} from Sheet (Standard)...`);
                        await query(
                            'UPDATE inventory SET name = ?, quantity = ?, price = ? WHERE id = ?',
                            [name, quantity, price, id]
                        );
                        await query(
                            'UPDATE sync_metadata SET checksum = ?, last_synced_at = NOW(), last_sync_source = "SHEET", sheet_row_index = ? WHERE id = ?',
                            [checksum, rowIndex, metadata[0].id]
                        );
                    }
                }
            }
        }
    }

    static async handleWebhookChange(payload: any) {
        await this.syncSheetsToDb();
    }

    private static normalizeRow(row: { name: any, quantity: any, price: any }) {
        return {
            name: String(row.name).trim(),
            quantity: parseInt(String(row.quantity), 10) || 0,
            price: parseFloat(String(row.price)).toFixed(2)
        };
    }
}
