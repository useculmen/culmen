import "@culmen/css/tabs.css";
import {
  browserStorage,
  browserUrl,
  urlList,
  urlText,
  writeUrlParam,
  type UrlHistory,
} from "@culmen/core/url-state";
import { useEffect, useLayoutEffect } from "react";
import { flushSync } from "react-dom";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount, mountWith } from "../story-support/mount.tsx";
import { Tabs } from "../tabs/index.ts";
import { useUrlLink, useUrlState } from "./index.ts";

const initial = location.href;

afterEach(() => {
  history.replaceState(history.state, "", initial);
  localStorage.clear();
});

const names = ["account", "billing", "team"];

function Settings({ history: entries }: { history?: UrlHistory }) {
  const [tab, setTab] = useUrlState("tab", urlText("account"), { history: entries });
  return (
    <Tabs.Root value={tab} onValueChange={setTab}>
      <Tabs.List aria-label="Settings">
        {names.map((name) => (
          <Tabs.Tab key={name} value={name}>
            {name}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {names.map((name) => (
        <Tabs.Panel key={name} value={name}>
          {name} panel
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}

const start = (search: string) => history.replaceState(history.state, "", search);

const tab = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find(
    (element) => element.textContent === name,
  )!;

const selected = () => document.querySelector('[role="tab"][aria-selected="true"]')?.textContent;

test("selects the tab named in the search params", () => {
  start("?tab=team");
  onTestFinished(mount(<Settings />, document.body));
  expect(selected()).toBe("team");
});

test("writes the selected tab to the URL and keeps other params", async () => {
  start("?q=shoes");
  onTestFinished(mount(<Settings />, document.body));
  expect(selected()).toBe("account");
  await userEvent.click(tab("billing"));
  expect(selected()).toBe("billing");
  expect(new URLSearchParams(location.search).get("tab")).toBe("billing");
  expect(new URLSearchParams(location.search).get("q")).toBe("shoes");
  await userEvent.click(tab("account"));
  expect(location.search).toBe("?q=shoes");
});

test("follows Back after a push", async () => {
  start("?tab=team");
  onTestFinished(mount(<Settings history="push" />, document.body));
  await userEvent.click(tab("billing"));
  expect(location.search).toBe("?tab=billing");
  history.back();
  await expect.poll(selected).toBe("team");
  expect(location.search).toBe("?tab=team");
});

function Chosen({ param, onRead }: { param: string; onRead: (value: string[]) => void }) {
  const [value, setValue] = useUrlState(param, { ...urlList });
  useEffect(() => onRead(value), [onRead, value]);
  return (
    <button type="button" onClick={() => setValue([...value, "new"])}>
      {value.join(" ")}
    </button>
  );
}

const button = () => document.querySelector("button")!;

test("gives the same value until the param changes, and follows another param", () => {
  start("?a=one&b=two");
  const onRead = vi.fn();
  const { dispose, set } = mountWith(
    "a",
    (param) => <Chosen param={param} onRead={onRead} />,
    document.body,
  );
  onTestFinished(dispose);
  set("a");
  expect(onRead.mock.calls).toEqual([[["one"]]]);
  set("b");
  expect(button().textContent).toBe("two");
  flushSync(() => button().click());
  expect(button().textContent).toBe("two new");
  expect(new URLSearchParams(location.search).get("b")).toBe("two,new");
});

function Size() {
  const [size, setSize] = useUrlState("size", urlText("small"), { source: settings });
  return (
    <button type="button" onClick={() => setSize("large")}>
      {size}
    </button>
  );
}

const settings = browserStorage("url-state-test");

test("keeps a setting that the browser refuses to store", () => {
  const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Full");
  });
  onTestFinished(() => setItem.mockRestore());
  onTestFinished(mount(<Size />, document.body));
  flushSync(() => button().click());
  expect(button().textContent).toBe("large");
});

const pageCodec = urlText("home");

function Pages() {
  const [page] = useUrlState("page", pageCodec);
  const linkTo = useUrlLink("page", pageCodec, { history: "push" });
  return (
    <>
      <a {...linkTo("team")}>Team</a>
      <a {...linkTo("home")}>Home</a>
      <output>{page}</output>
    </>
  );
}

const shown = () => document.querySelector("output")!.textContent;

test("a link changes the page in place, and keeps the browser's own ways to open it", async () => {
  start("?q=shoes");
  onTestFinished(mount(<Pages />, document.body));
  const [team, home] = document.querySelectorAll("a");
  expect(team!.getAttribute("href")).toBe("?q=shoes&page=team");
  await userEvent.click(team!);
  expect(shown()).toBe("team");
  expect(location.search).toBe("?q=shoes&page=team");
  flushSync(() => writeUrlParam(browserUrl, "q", urlText(), "hats"));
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
  expect(leftToBrowser).toBe(true);
  expect(shown()).toBe("team");
});

function ChooseTeam({ write }: { write: (value: string) => void }) {
  useLayoutEffect(() => write("team"), [write]);
  return null;
}

test("takes a value that a child writes in its first layout effect", () => {
  const codec = urlText("account");
  function App() {
    const [value, setValue] = useUrlState("tab", codec);
    return (
      <p>
        {value}
        <ChooseTeam write={setValue} />
      </p>
    );
  }
  onTestFinished(mount(<App />, document.body));
  expect(document.querySelector("p")!.textContent).toBe("team");
  expect(new URLSearchParams(location.search).get("tab")).toBe("team");
});
