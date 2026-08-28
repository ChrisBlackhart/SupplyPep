import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = defineConfig([
  ...nextVitals,
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "legacy-theme/**",
    "migration-data/**",
    "supabase/**",
    "scripts/**",
  ]),
]);

export default eslintConfig;
