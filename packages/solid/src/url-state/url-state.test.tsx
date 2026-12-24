import "@culmen/css/tabs.css";
import { render } from "@solidjs/web";
import { flush, For } from "solid-js";
import { browserUrl, urlText, writeUrlParam, type UrlHistory } from "@culmen/core/url-state";
import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { Tabs } from "../tabs/tabs.tsx";
import { createUrlState } from "./url-state.ts";

const initial = location.href;
let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  document.body.replaceChildren();
  history.replaceState(history.state, "", initial);
});

const names = ["account", "billing", "team"];

const show = (history: UrlHistory = "replace") => {
  dispose = render(() => {
    const [tab, setTab] = createUrlState("tab", urlText("account"), { history });
    return (
      <Tabs.Root value={tab()} onValueChange={setTab}>
        <Tabs.List aria-label="Settings">
          <For each={names}>{(name) => <Tabs.Tab value={name}>{name}</Tabs.Tab>}</For>
        </Tabs.List>
        <For each={names}>{(name) => <Tabs.Panel value={name}>{name} panel</Tabs.Panel>}</For>
      </Tabs.Root>
    );
  }, document.body);
  flush();
};

const tab = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find(
    (element) => element.textContent === name,
  )!;

const selected = () => document.querySelector('[role="tab"][aria-selected="true"]')?.textContent;

test("selects the tab named in the search params", () => {
  history.replaceState(history.state, "", "?tab=team");
  show();
  expect(selected()).toBe("team");
});

test("writes the selected tab to the URL and keeps other params", async () => {
  history.replaceState(history.state, "", "?q=shoes");
  show();
  expect(selected()).toBe("account");
  await userEvent.click(tab("billing"));
  flush();
  expect(selected()).toBe("billing");
  expect(new URLSearchParams(location.search).get("tab")).toBe("billing");
  expect(new URLSearchParams(location.search).get("q")).toBe("shoes");
  await userEvent.click(tab("account"));
  flush();
  expect(location.search).toBe("?q=shoes");
});

test("follows Back after a push", async () => {
  history.replaceState(history.state, "", "?tab=team");
  show("push");
  await userEvent.click(tab("billing"));
  flush();
  expect(location.search).toBe("?tab=billing");
  const popped = new Promise((resolve) => addEventListener("popstate", resolve, { once: true }));
  history.back();
  await popped;
  flush();
  expect(location.search).toBe("?tab=team");
  expect(selected()).toBe("team");
});

const shown = () => document.querySelector("output")!.textContent;

test("a link changes the page in place, and keeps the browser's own ways to open it", async () => {
  history.replaceState(history.state, "", "?q=shoes");
  dispose = render(() => {
    const [page, , linkTo] = createUrlState("page", urlText("home"), { history: "push" });
    return (
      <>
        <a {...linkTo("team")}>Team</a>
        <a {...linkTo("home")}>Home</a>
        <output>{page()}</output>
      </>
    );
  }, document.body);
  flush();
  const [team, home] = document.querySelectorAll("a");
  expect(team!.getAttribute("href")).toBe("?q=shoes&page=team");
  await userEvent.click(team!);
  flush();
  expect(shown()).toBe("team");
  expect(location.search).toBe("?q=shoes&page=team");
  writeUrlParam(browserUrl, "q", urlText(), "hats");
  flush();
  expect(home!.getAttribute("href")).toBe("?q=hats");
  let leftToBrowser = false;
  document.addEventListener(
    "click",
    (event) => {
      leftToBrowser = !event.defaultPrevented;
      event.preventDefault();
    },
    { once: true },
  );
  home!.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }));
  flush();
  expect(leftToBrowser).toBe(true);
  expect(shown()).toBe("team");
});
