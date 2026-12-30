const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8787";

const appUrl = (
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:9001"
).replace(/\/$/, "");

export const publicEnv = {
  apiUrl,
  appUrl,
};
