// Side-effect CSS imports (uniwind's Metro transform consumes them).
// Expo's generated expo-env.d.ts also covers this once `expo start` has run.
declare module "*.css";

declare module "*.png" {
  const asset: number;
  export default asset;
}

declare module "*.webp" {
  const asset: number;
  export default asset;
}
