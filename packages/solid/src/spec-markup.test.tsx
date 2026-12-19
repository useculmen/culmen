import { render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite";
import { expect, inject, test } from "vitest";
import { commands } from "vitest/browser";
import preview from "../.storybook/preview.ts";

setProjectAnnotations(preview);

const name = inject("specMarkup");

const modules = import.meta.glob<Parameters<typeof composeStories>[0]>("./**/*.stories.tsx");

const specMarkup = (root: Element) => {
  const copy = root.cloneNode(true) as Element;
  for (const element of [copy, ...copy.querySelectorAll("*")]) {
    element.removeAttribute("data-slot");
    element.removeAttribute("style");
  }
  const comments = document.createTreeWalker(copy, NodeFilter.SHOW_COMMENT);
  const found: Node[] = [];
  while (comments.nextNode()) found.push(comments.currentNode);
  for (const comment of found) comment.parentNode?.removeChild(comment);
  return copy.outerHTML.replaceAll(/ui-sdk-[a-z0-9]+-\d+-/g, "").replaceAll('=""', "");
};

test.runIf(name)("prints the markup that the component's first story renders", async () => {
  const load = modules[`./${name}/${name}.stories.tsx`];
  expect(load, `no stories for ${name}`).toBeDefined();
  const [Story] = Object.values(composeStories(await load!())) as (() => JSX.Element)[];
  render(() => Story!(), document.body);
  flush();
  const part = document.querySelector(`.culmen-${name}`);
  const root = part?.closest(".culmen-field") ?? part;
  expect(root, `the first story renders no .culmen-${name}`).not.toBeNull();
  await commands.printSpecMarkup(specMarkup(root!));
});
