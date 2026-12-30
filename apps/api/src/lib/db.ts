import postgres from "postgres";

// A Worker may hold at most six open connections at a time; leave one free.
const MAX_CONNECTIONS = 5;

// One client per request, through Hyperdrive.
export const createDbClient = (connectionString: string) =>
  postgres(connectionString, { max: MAX_CONNECTIONS });
