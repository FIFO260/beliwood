import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Impeccable (nainštalovaný skill a agenti) — cudzí, generovaný kód,
    // nie súčasť webu. Lintovať ho nemá zmysel a jeho upozornenia by
    // prekryli tie naše.
    ".claude/**",
    // Robot Framework (fáza 4c): virtuálne prostredie Pythonu obsahuje
    // cudzí JavaScript knižnice Browser; výsledky behov sú generované.
    "robot/.venv/**",
    "robot/results/**",
  ]),
]);

export default eslintConfig;
