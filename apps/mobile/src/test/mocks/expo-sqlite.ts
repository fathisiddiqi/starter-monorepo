import { vi } from "vitest";

export const createSQLiteMockDatabase = () => ({
  closeAsync: vi.fn(async () => undefined),
  runAsync: vi.fn(async () => undefined),
  serializeAsync: vi.fn(async () => new Uint8Array([1, 2, 3, 4])),
});

export type SQLiteDatabase = ReturnType<typeof createSQLiteMockDatabase>;

export const backupDatabaseAsync = vi.fn(async () => undefined);
export const deleteDatabaseAsync = vi.fn(async () => undefined);
export const deserializeDatabaseAsync = vi.fn(async () =>
  createSQLiteMockDatabase(),
);
export const openDatabaseAsync = vi.fn(async () => createSQLiteMockDatabase());
