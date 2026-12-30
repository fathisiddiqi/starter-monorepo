import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import type { StarterDB } from "@/db/database";

import { getDatabase } from "./database";

const DBContext = createContext<StarterDB | null>(null);

/** Gate — opens the DB once and makes it available to all `useQuery` hooks. */
export function DBProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<StarterDB | null>(null);
  const [error, setError] = useState(false);
  const [queryClient] = useState(() => new QueryClient());

  const startup = useRef<Promise<void> | null>(null);
  const initialize = useCallback(() => {
    if (startup.current) return startup.current;
    startup.current = (async () => {
      try {
        const nextDb = await getDatabase();
        setDb(nextDb);
      } catch {
        setError(true);
      } finally {
        startup.current = null;
      }
    })();
    return startup.current;
  }, []);
  useEffect(() => {
    void Promise.resolve().then(initialize);
  }, [initialize]);

  if (!db) {
    return (
      <View
        style={{
          backgroundColor: "#f8fafc",
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          gap: 12,
        }}
      >
        {error ? (
          <>
            <Text>Could not open your data. Your saved database has been retained.</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setError(false);
                void initialize();
              }}
            >
              <Text>Retry</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator />
        )}
      </View>
    );
  }

  return (
    <DBContext.Provider value={db}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </DBContext.Provider>
  );
}

/** One hook to rule them all — returns the ready Drizzle instance. */
export function useDB(): StarterDB {
  const db = useContext(DBContext);

  if (!db) {
    throw new Error("useDB must be used within a <DBProvider>");
  }

  return db;
}
