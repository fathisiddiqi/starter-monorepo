import { useIsFocused } from "expo-router";

/**
 * Whether the screen rendering the caller is the one the user is looking at.
 * Tabs and the screens under a pushed screen stay mounted; queries pass this as
 * `subscribed` so only the visible screen reloads after a change. A hidden
 * screen reloads its stale data when it comes back into view.
 */
export function useScreenFocused() {
  return useIsFocused();
}
