import { drizzle, type ExpoSQLiteDatabase } from "drizzle-orm/expo-sqlite";
import { migrate } from "drizzle-orm/expo-sqlite/migrator";
import * as SQLite from "expo-sqlite";

import { drizzleMigrations } from "./migrations";
import { schema } from "./schema/sqlite";

/**
 * Drizzle database instance returned by `getDatabase()` — the mobile
 * equivalent of the API's `DatabaseContext`. Synchronous under the hood via
 * expo-sqlite's sync API; carries the full schema so the query builder is
 * fully typed.
 */
export type StarterDB = ExpoSQLiteDatabase<typeof schema>;

let databasePromise: Promise<StarterDB> | null = null;
let expoDatabasePromise: Promise<SQLite.SQLiteDatabase> | null = null;
export const DATABASE_NAME = "starter.db";

export async function getExpoDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!expoDatabasePromise) {
    expoDatabasePromise = SQLite.openDatabaseAsync(DATABASE_NAME, {
      enableChangeListener: true,
    });
  }

  return expoDatabasePromise;
}

export async function resetDatabaseConnection() {
  const expoDatabase = await expoDatabasePromise?.catch(() => null);

  if (expoDatabase) {
    await expoDatabase.closeAsync().catch(() => undefined);
  }

  databasePromise = null;
  expoDatabasePromise = null;
}

export async function getDatabase(): Promise<StarterDB> {
  if (!databasePromise) {
    databasePromise = getExpoDatabase().then(async (expo) => {
      const db = drizzle(expo, { schema });
      await migrate(db, drizzleMigrations);
      return db;
    });
  }

  return databasePromise;
}
