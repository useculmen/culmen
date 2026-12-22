import associations from "./file-associations.json" with { type: "json" };

export const fileTypeIconNames = [
  "file",
  "document",
  "typescript",
  "typescript-def",
  "test-ts",
  "react_ts",
  "javascript",
  "test-js",
  "react",
  "test-jsx",
  "json",
  "yaml",
  "xml",
  "markdown",
  "readme",
  "license",
  "changelog",
  "html",
  "css",
  "sass",
  "tailwindcss",
  "vue",
  "svelte",
  "astro",
  "python",
  "jupyter",
  "go",
  "rust",
  "java",
  "swift",
  "c",
  "cpp",
  "csharp",
  "php",
  "ruby",
  "lua",
  "dart",
  "elixir",
  "haskell",
  "scala",
  "r",
  "julia",
  "zig",
  "nix",
  "console",
  "database",
  "graphql",
  "prisma",
  "http",
  "settings",
  "tune",
  "lock",
  "key",
  "certificate",
  "log",
  "diff",
  "git",
  "docker",
  "kubernetes",
  "terraform",
  "nodejs",
  "npm",
  "vite",
  "vitest",
  "eslint",
  "prettier",
  "storybook",
  "figma",
  "image",
  "svg",
  "font",
  "audio",
  "video",
  "pdf",
  "word",
  "powerpoint",
  "table",
  "zip",
] as const;

export type FileTypeIconName = (typeof fileTypeIconNames)[number];

const names: Record<string, FileTypeIconName | undefined> = associations.names as never;
const extensions: Record<string, FileTypeIconName | undefined> = associations.extensions as never;
const longestExtension = Math.max(...Object.keys(extensions).map((key) => key.split(".").length));

export function fileTypeIcon(path: string): FileTypeIconName {
  const name = path
    .slice(Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")) + 1)
    .toLowerCase();
  const exact = names[name];
  if (exact) return exact;
  const dots: number[] = [];
  for (let dot = name.length; dots.length < longestExtension && dot > 0;) {
    dot = name.lastIndexOf(".", dot - 1);
    if (dot === -1) break;
    dots.unshift(dot);
  }
  for (const dot of dots) {
    const match = extensions[name.slice(dot + 1)];
    if (match) return match;
  }
  return "file";
}
