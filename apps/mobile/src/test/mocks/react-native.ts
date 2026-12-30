export const ActivityIndicator = "ActivityIndicator";
export const Modal = "Modal";
export const Pressable = "Pressable";
export const ScrollView = "ScrollView";
export const Text = "Text";
export const TextInput = "TextInput";
export const View = "View";
export const FlatList = "FlatList";

export const Alert = {
  alert: () => undefined,
};

export const StyleSheet = {
  absoluteFill: {},
  create: <T,>(styles: T) => styles,
};

export const Platform = {
  OS: "android",
  select: <T,>(options: Partial<Record<string, T>> & { default?: T }) =>
    options.android ?? options.default,
};

export const Linking = {
  openURL: async () => undefined,
};

export const useWindowDimensions = () => ({ width: 390, height: 844 });

type AppStateListener = (state: string) => void;
const appStateListeners = new Set<AppStateListener>();

export const AppState = {
  currentState: "active",
  addEventListener: (_event: string, listener: AppStateListener) => {
    appStateListeners.add(listener);
    return { remove: () => appStateListeners.delete(listener) };
  },
};

export function emitAppStateChange(state: string) {
  AppState.currentState = state;
  for (const listener of [...appStateListeners]) listener(state);
}
