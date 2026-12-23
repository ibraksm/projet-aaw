import type { Cell, SheetStore } from "../src/services/spreadsheet.ts";

// Faux tableur en mémoire : les tests ne touchent pas à la vraie feuille
export function fakeStore(tables: Record<string, Cell[][]> = {}): SheetStore {
  const rows = (table: string) => (tables[table] ??= []);
  return {
    read: async (table) => rows(table).map((row) => [...row]),
    append: async (table, row) => void rows(table).push(row),
    update: async (table, index, row) => void (rows(table)[index] = row),
  };
}
