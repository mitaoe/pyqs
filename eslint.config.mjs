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

const fileNameReaders = {
  group: ["@/features/catalog/paper-details", "@/features/catalog/same-name-labels"],
  message: "Only the catalog reads meaning from a file name; use getSubjectPapers.",
}

function restrictImports(files, group, message, extra = []) {
  return {
    files,
    rules: { "no-restricted-imports": ["error", { patterns: [{ group, message }, ...extra] }] },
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
      feature === "catalog" ? [] : [fileNameReaders],
    ),
  ),
  restrictImports(
    ["src/components/**", "src/hooks/**", "src/lib/**", "src/config/**"],
    ["@/app/**", "@/features/**"],
    "Shared code must not import a feature or a route.",
  ),
  {
    files: ["src/app/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [fileNameReaders] }] },
  },
  restrictImports(
    ["src/components/layout/**"],
    ["@/app/**", "@/features/*/**", "!@/features/settings/**"],
    "The page shell may mount settings only.",
  ),
]

const filledBlue = "Filled blue comes from buttonLook or the bg-fill colour, never a blue shade."

const oneHistoryWriter = "Only src/lib/history-entry.ts touches window.history."

const eslintConfig = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  prettier,
  ...importDirection,
  {
    files: ["src/**"],
    ignores: ["src/lib/history-entry.ts"],
    rules: {
      "no-restricted-properties": [
        "error",
        { object: "window", property: "history", message: oneHistoryWriter },
      ],
      "no-restricted-globals": ["error", { name: "history", message: oneHistoryWriter }],
    },
  },
  {
    files: ["src/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "Literal[value=/bg-blue-/]", message: filledBlue },
        { selector: "TemplateElement[value.raw=/bg-blue-/]", message: filledBlue },
      ],
    },
  },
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
