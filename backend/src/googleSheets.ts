import dotenv from 'dotenv';
import { google } from 'googleapis';

dotenv.config();

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets'];

const auth = new google.auth.JWT({
    email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    scopes: SCOPES,
});

const sheets = google.sheets({ version: 'v4', auth });

export async function getSheetData(spreadsheetId: string, range: string) {
    const response = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range,
    });
    return response.data.values;
}

export async function updateSheetRow(spreadsheetId: string, range: string, values: any[][]) {
    await sheets.spreadsheets.values.update({
        spreadsheetId,
        range,
        valueInputOption: 'RAW',
        requestBody: { values },
    });
}

export async function appendSheetRow(spreadsheetId: string, range: string, values: any[][]) {
    await sheets.spreadsheets.values.append({
        spreadsheetId,
        range,
        valueInputOption: 'RAW',
        requestBody: { values },
    });
}

export async function clearSheetRange(spreadsheetId: string, range: string) {
    await sheets.spreadsheets.values.clear({
        spreadsheetId,
        range,
    });
}
