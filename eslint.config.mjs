import nextCoreWebVitals from "eslint-config-next/core-web-vitals"
import nextTypescript from "eslint-config-next/typescript"
import prettier from "eslint-config-prettier/flat"

const featureImports = {
  catalog: [],
  home: [],
  "server-status": [],
  downloads: ["catalog"],
  "subject-index": ["catalog"],
  "directory-browser": ["downloads"],
  settings: ["catalog", "downloads"],
  "pdf-viewer": ["catalog", "downloads"],
  "subject-papers": ["catalog", "downloads", "pdf-viewer", "server-status"],
}

function restrictImports(files, group, message) {
  return {
    files,
    rules: { "no-restricted-imports": ["error", { patterns: [{ group, message }] }] },
  }
}

const importDirection = [
  ...Object.entries(featureImports).map(([feature, allowed]) =>
    restrictImports(
      [`src/features/${feature}/**`],
      [
        "@/app/**",
        "@/features/*/**",
        ...[feature, ...allowed].map((name) => `!@/features/${name}/**`),
      ],
      `${feature} may import these features only: ${allowed.join(", ") || "none"}.`,
    ),
  ),
  restrictImports(
    ["src/components/**", "src/hooks/**", "src/lib/**", "src/config/**"],
    ["@/app/**", "@/features/**"],
    "Shared code must not import a feature or a route.",
  ),
  restrictImports(
    ["src/components/layout/**"],
    ["@/app/**", "@/features/*/**", "!@/features/settings/**"],
    "The page shell may mount settings only.",
  ),
]

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  prettier,
  ...importDirection,
  {
    files: ["e2e/**"],
    rules: { "react-hooks/rules-of-hooks": "off" },
  },
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      "test-results/**",
      "playwright-report/**",
      "vendor/**",
      "public/pdfjs/**",
    ],
  },
]

export default eslintConfig
