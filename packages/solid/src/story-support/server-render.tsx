import { generateHydrationScript, renderToString, type JSX } from "@solidjs/web";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite/next";
import preview from "../../.storybook/preview.ts";

const modules = import.meta.glob<Parameters<typeof composeStories>[0]>(
  ["../**/*.stories.tsx", "./story-support/theme-page.tsx"],
  { base: "../" },
);

export async function renderStory(path: string, name: string, timeZone?: string) {
  const load = modules[path];
  if (!load) throw new Error(`no stories at ${path}`);
  const module = await load();
  setProjectAnnotations(preview);
  const stories = composeStories(module) as Record<string, () => JSX.Element>;
  const Story = stories[name];
  if (!Story) throw new Error(`no story ${name} in ${path}`);
  const { TZ: ownZone } = process.env;
  if (timeZone) process.env.TZ = timeZone;
  try {
    return { script: generateHydrationScript(), html: renderToString(() => Story()) };
  } finally {
    if (ownZone === undefined) delete process.env.TZ;
    else process.env.TZ = ownZone;
  }
}
