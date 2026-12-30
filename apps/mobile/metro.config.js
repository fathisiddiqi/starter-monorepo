const { getDefaultConfig } = require("expo/metro-config");
const { withUniwindConfig } = require("uniwind/metro");

const config = getDefaultConfig(__dirname);

// withUniwindConfig must be the OUTERMOST Metro wrapper.
module.exports = withUniwindConfig(config, {
  cssEntryFile: "./src/global.css",
  extraThemes: ["calm"],
  dtsFile: "./src/uniwind-types.d.ts",
  polyfills: { rem: 16 },
});
