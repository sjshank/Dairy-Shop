import eslintJs from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier";
import jsdoc from "eslint-plugin-jsdoc";
import globals from "globals";
import eslintTs from "typescript-eslint";

export default eslintTs.config(
  {
    ignores: ["**/node_modules/**", "**/dist/**", "**/.next/**", "**/out/**", "**/next-env.d.ts", "**/next.config.js"],
  },
  eslintJs.configs.recommended,
  ...eslintTs.configs.recommended,
  {
    name: "dairy/typescript",
    files: ["**/*.{ts,tsx}"],
    plugins: { jsdoc },
    languageOptions: {
      globals: { ...globals.node, ...globals.browser, ...globals.es2024 },
      sourceType: "module",
    },
    rules: {
      "@typescript-eslint/explicit-member-accessibility": "error",
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      "jsdoc/require-jsdoc": [
        "warn",
        {
          publicOnly: true,
          require: { ArrowFunctionExpression: true, ClassDeclaration: true, MethodDefinition: true },
        },
      ],
    },
  },
  {
    files: ["**/*.test.ts"],
    rules: { "jsdoc/require-jsdoc": "off" },
  },
  eslintConfigPrettier,
);
