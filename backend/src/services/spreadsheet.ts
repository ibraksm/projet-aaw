import { google } from "googleapis";
import dotenv from "dotenv";

dotenv.config();

export type Cell = string | number | boolean;

export interface SheetStore {
  read(table: string): Promise<Cell[][]>;
  append(table: string, row: Cell[]): Promise<void>;
  update(table: string, index: number, row: Cell[]): Promise<void>;
}

const sheets = google.sheets({
  version: "v4",
  auth: new google.auth.GoogleAuth({
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  })
});

const spreadsheetId = () => process.env.GOOGLE_SHEET_ID!;

const valueInputOption = "RAW";

export const googleSheetStore: SheetStore = {
  async read(table) {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: spreadsheetId(),
      range: `'${table}'!A2:Z`,
      valueRenderOption: "UNFORMATTED_VALUE",
    });
    return response.data.values ?? [];
  },

  async append(table, row) {
    await sheets.spreadsheets.values.append({
      spreadsheetId: spreadsheetId(),
      range: `'${table}'!A1`,
      valueInputOption,
      requestBody: { values: [row] },
    });
  },

  async update(table, index, row) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: spreadsheetId(),
      range: `'${table}'!A${index + 2}`, // +1 pour l'en-tête, +1 car A1 commence à 1
      valueInputOption,
      requestBody: { values: [row] },
    });
  },
};
