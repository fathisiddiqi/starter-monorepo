const path = require("node:path");
const expoConfig = require("eslint-config-expo/flat");
const { defineConfig } = require("eslint/config");

module.exports = defineConfig([
  expoConfig,
  {
    settings: {
      "import/resolver": {
        node: {
          moduleDirectory: [
            path.join(__dirname, "node_modules"),
            "node_modules",
          ],
        },
      },
    },
  },
]);
