import { createElement, useEffect, useState } from "react";
import { Button } from "storybook/internal/components";
import { addons, types, useStorybookState } from "storybook/manager-api";
import { create, getPreferredColorScheme } from "storybook/theming/emotion";

const frameworks = { solid: "Solid", react: "React" };

const match = /^(.*\/)(solid|react)\/(?:index\.html)?$/.exec(window.location.pathname);

if (match) {
  const base = match[1]!;
  const current = match[2] as keyof typeof frameworks;
  const other = current === "solid" ? "react" : "solid";
  const home = `${base}${other}/`;
  const otherEntries = fetch(`${home}index.json`)
    .then((response) => response.json())
    .then(({ entries }: { entries: Record<string, { type: string }> }) => entries)
    .catch(() => ({}));

  const FrameworkLink = () => {
    const { storyId } = useStorybookState();
    const [entries, setEntries] = useState<Record<string, { type: string }>>({});
    useEffect(() => void otherEntries.then(setEntries), []);
    const docsId = storyId?.replace(/--.*$/, "--docs");
    const id = [storyId, docsId].find((candidate) => candidate && candidate in entries);
    const href = id ? `${home}?path=/${entries[id]!.type}/${id}` : home;
    const label = id ? `See in ${frameworks[other]}` : `${frameworks[other]} Storybook`;
    return createElement(
      Button,
      { asChild: true, variant: "ghost", size: "small", ariaLabel: false },
      createElement("a", { href }, label),
    );
  };

  addons.setConfig({
    theme: create({
      base: getPreferredColorScheme(),
      brandTitle: `Culmen for ${frameworks[current]}`,
      brandUrl: "./",
    }),
  });
  addons.register("culmen/framework", () => {
    addons.add("culmen/framework/link", {
      type: types.TOOL,
      title: "Framework",
      render: () => createElement(FrameworkLink),
    });
  });
}
