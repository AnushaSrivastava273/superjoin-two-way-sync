import cors from 'cors';
import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import morgan from 'morgan';
import { pool } from './db';
import { SyncEngine } from './syncEngine';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(morgan('dev'));
app.use(express.json());

// --- SYNC ENDPOINTS ---

// Google Apps Script calls this when Sheet is edited
app.post('/webhook', async (req: Request, res: Response) => {
    try {
        console.log('Received webhook from Google Sheets');
        await SyncEngine.syncSheetsToDb();
        res.status(200).json({ success: true, message: 'Sync triggered' });
    } catch (error: any) {
        console.error('Webhook Error:', error.message);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Manual trigger for DB -> Sheets sync
app.post('/sync/db-to-sheets', async (req: Request, res: Response) => {
    try {
        await SyncEngine.syncDbToSheets();
        res.json({ success: true });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// --- DATA ENDPOINTS (for UI) ---

app.get('/data/inventory', async (req: Request, res: Response) => {
    try {
        const [rows] = await pool.query('SELECT * FROM inventory');
        res.json(rows);
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/data/inventory', async (req: Request, res: Response) => {
    try {
        const { name, quantity, price } = req.body;
        await pool.query('INSERT INTO inventory (name, quantity, price) VALUES (?, ?, ?)', [name, quantity, price]);
        // Trigger sync immediately after local change
        SyncEngine.syncDbToSheets().catch(console.error);
        res.status(201).json({ success: true });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

app.put('/data/inventory/:id', async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, quantity, price } = req.body;
        await pool.query('UPDATE inventory SET name = ?, quantity = ?, price = ? WHERE id = ?', [name, quantity, price, id]);
        // Trigger sync immediately after local change
        SyncEngine.syncDbToSheets().catch(console.error);
        res.json({ success: true });
    } catch (error: any) {
        res.status(500).json({ error: error.message });
    }
});

// --- BACKGROUND POLLING ---
// Poll DB for changes every 30 seconds (fallback search)
setInterval(() => {
    console.log('⏰ Triggering background sync cycle...');
    SyncEngine.syncDbToSheets().catch(console.error);
    SyncEngine.syncSheetsToDb().catch(console.error);
}, 30000);

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});
