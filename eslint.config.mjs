import js from "@eslint/js";
import ts from "typescript-eslint";
import { builtinModules } from "node:module";
export default ts.config(
  { ignores: ["out/**", "node_modules/**", "dist/**"] },
  js.configs.recommended,
  ...ts.configs.recommended,
  {
    files: ["src/renderer/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: ["electron", ...builtinModules], patterns: ["node:*"] },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: 'JSXAttribute[name.name="dangerouslySetInnerHTML"]',
          message: "Render untrusted output as text.",
        },
        {
          selector: 'MemberExpression[property.name="innerHTML"]',
          message: "No HTML insertion.",
        },
      ],
    },
  },
);
