import type { ExpoConfig } from "expo/config";

type StarterExpoConfig = ExpoConfig & {
  newArchEnabled: boolean;
};

const appEnv =
  process.env.EXPO_PUBLIC_APP_ENV ||
  (process.env.EAS_BUILD_PROFILE === "development"
    ? "development"
    : "production");
const isDevelopmentBuild = appEnv === "development";
const baseIdentifier = "com.example.starter";
const identifier = isDevelopmentBuild
  ? `${baseIdentifier}.dev`
  : baseIdentifier;
const version = "1.0.0";
const androidVersionCode = 1;

const config: StarterExpoConfig = {
  name: isDevelopmentBuild ? "Starter Dev" : "Starter",
  slug: "starter",
  version,
  runtimeVersion: { policy: "appVersion" },
  // TODO: after `eas init`, add your EAS Updates URL here:
  // updates: { url: "https://u.expo.dev/<project-id>" },
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  scheme: isDevelopmentBuild ? "starter-dev" : "starter",
  userInterfaceStyle: "light",
  newArchEnabled: true,
  ios: {
    bundleIdentifier: identifier,
  },
  android: {
    package: identifier,
    versionCode: androidVersionCode,
  },
  web: { output: "static", favicon: "./assets/images/favicon.png" },
  plugins: [
    "expo-router",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#f8fafc",
        image: "./assets/images/splash-icon.png",
        imageWidth: 124,
      },
    ],
  ],
  experiments: { typedRoutes: true, reactCompiler: true },
  extra: {
    router: {},
    // TODO: after `eas init`, add your EAS project id here:
    // eas: { projectId: "<project-id>" },
  },
};

export default config;
