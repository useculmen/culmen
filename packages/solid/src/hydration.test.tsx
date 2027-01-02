import { hydrate, render, type JSX } from "@solidjs/web";
import { flush } from "solid-js";
import { composeStories, setProjectAnnotations } from "storybook-solidjs-vite";
import { afterEach, expect, onTestFinished, test, vi } from "vitest";
import { commands } from "vitest/browser";
import preview from "../.storybook/preview.ts";
import * as checkboxGroup from "./checkbox-group/checkbox-group.stories.tsx";
import * as dateTimeField from "./date-time-field/date-time-field.stories.tsx";
import * as form from "./form/form.stories.tsx";
import * as jobTray from "./job-tray/job-tray.stories.tsx";
import { PageHeader } from "./page-header/page-header.tsx";
import * as pageHeader from "./page-header/page-header.stories.tsx";
import * as times from "./time/time.stories.tsx";
import * as textArea from "./text-area/text-area.stories.tsx";
import * as textField from "./text-field/text-field.stories.tsx";
import * as phoneField from "./phone-field/phone-field.stories.tsx";
import * as requestForm from "./request-form/request-form.stories.tsx";
import * as signIn from "./sign-in/sign-in.stories.tsx";
import * as themePage from "./story-support/theme-page.tsx";
import * as tracker from "./blocks/tracker.stories.tsx";

setProjectAnnotations(preview);

const modules = {
  "./blocks/tracker.stories.tsx": tracker,
  "./checkbox-group/checkbox-group.stories.tsx": checkboxGroup,
  "./request-form/request-form.stories.tsx": requestForm,
  "./sign-in/sign-in.stories.tsx": signIn,
  "./text-area/text-area.stories.tsx": textArea,
};

let dispose: (() => void) | undefined;

afterEach(() => {
  dispose?.();
  dispose = undefined;
  document.body.replaceChildren();
  Reflect.deleteProperty(globalThis, "_$HY");
});

test("a stored setting applies once a server render has hydrated", async () => {
  const path = "./blocks/tracker.stories.tsx";
  const Story = composeStories(modules[path]) as Record<string, () => JSX.Element>;
  const { script, html } = await commands.renderStoryOnServer(path, "TrackerList");
  document.body.append(document.createRange().createContextualFragment(script));
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  localStorage.setItem("tracker-example", "collapsed=1");
  onTestFinished(() => localStorage.removeItem("tracker-example"));
  const state = () => host.querySelector(".culmen-sidebar")!.getAttribute("data-state");
  expect(state()).toBe("expanded");
  dispose = hydrate(() => Story.TrackerList!(), host);
  flush();
  await expect.poll(state).toBe("collapsed");
});

test.each<[keyof typeof modules, string, (host: HTMLElement) => void, boolean]>([
  [
    "./checkbox-group/checkbox-group.stories.tsx",
    "Invalid",
    (host) => host.querySelectorAll("input")[1]!.click(),
    true,
  ],
  [
    "./text-area/text-area.stories.tsx",
    "CharacterLimit",
    (host) => {
      host.querySelector("textarea")!.value = "a".repeat(90);
    },
    false,
  ],
  [
    "./sign-in/sign-in.stories.tsx",
    "EmailFirst",
    (host) => {
      host.querySelector("input")!.value = "mona@example.com";
    },
    true,
  ],
])("%s %s counts what the person entered before it hydrated", async (path, name, enter, valid) => {
  const Story = composeStories(modules[path]) as Record<string, () => JSX.Element>;
  const { script, html } = await commands.renderStoryOnServer(path, name);
  document.body.append(document.createRange().createContextualFragment(script));
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  enter(host);
  dispose = hydrate(() => Story[name]!(), host);
  flush();
  const control = host.querySelector<HTMLInputElement>("input, textarea")!;
  await expect.poll(() => control.checkValidity()).toBe(valid);
});

test.each([
  ["untouched", undefined, "2027-01-14T09:30:15Z"],
  ["changed before it hydrated", "2027-02-01T08:00", new Date("2027-02-01T08:00").toISOString()],
])("a time from a server in another time zone, %s, is the person's own", async (_, typed, sent) => {
  const path = "./request-form/request-form.stories.tsx";
  const Story = composeStories(modules[path]).EveryKindOfField;
  const { script, html } = await commands.renderStoryOnServer(
    path,
    "EveryKindOfField",
    "Pacific/Kiritimati",
  );
  document.body.append(document.createRange().createContextualFragment(script));
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const time = host.querySelector<HTMLInputElement>("[type=datetime-local]")!;
  expect(time.value).toBe("2027-01-14T23:30");
  if (typed) time.value = typed;
  const onAnswer = vi.fn();
  dispose = hydrate(() => <Story onAnswer={onAnswer} />, host);
  flush();
  await expect.poll(() => new Date(time.value).toISOString().slice(0, 16)).toBe(sent.slice(0, 16));
  host.querySelector<HTMLInputElement>("[type=text]")!.value = "Renewal";
  host.querySelector("form")!.requestSubmit();
  expect(onAnswer).toHaveBeenLastCalledWith(expect.objectContaining({ start: sent }));
});

const served = async (path: string, name: string) => {
  const { script, html } = await commands.renderStoryOnServer(path, name);
  document.body.append(document.createRange().createContextualFragment(script));
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  return host;
};

test("a stored color mode shows as the choice once a server render has hydrated", async () => {
  const root = document.documentElement;
  localStorage.setItem("culmen-mode", "dark");
  root.dataset.mode = "dark";
  const seen: unknown[] = [];
  const observer = new MutationObserver(() => seen.push(root.dataset.mode));
  observer.observe(root, { attributeFilter: ["data-mode"] });
  onTestFinished(() => {
    observer.disconnect();
    localStorage.removeItem("culmen-mode");
    delete root.dataset.mode;
  });
  const Story = composeStories(themePage).ThemePage as () => JSX.Element;
  const host = await served("./story-support/theme-page.tsx", "ThemePage");
  const pressed = () => host.querySelector("[aria-pressed=true]")!.textContent;
  expect(pressed()).toBe("system");
  dispose = hydrate(() => <Story />, host);
  flush();
  await expect.poll(pressed).toBe("dark");
  expect(seen.filter((mode) => mode !== "dark")).toEqual([]);
  host.querySelector("button")!.click();
  await expect.poll(pressed).toBe("system");
});

test.each([
  ["untouched", undefined, "2026-10-14T13:30:00.000Z"],
  ["with a date typed before it hydrated", "10/15/2026", undefined],
])("a server that does not know the time zone shows no wrong time, %s", async (_, typed, sent) => {
  const path = "./date-time-field/date-time-field.stories.tsx";
  const Story = composeStories(dateTimeField).BrowserTimeZone as () => JSX.Element;
  const parent = document.body.appendChild(document.createElement("form"));
  const host = await served(path, "BrowserTimeZone");
  parent.append(host);
  const [date, hour] = host.querySelectorAll<HTMLInputElement>("input");
  expect([date!.value, hour!.value]).toEqual(["", ""]);
  expect(parent.checkValidity()).toBe(true);
  expect(new FormData(parent).get("start")).toBe("2026-10-14T13:30:00.000Z");
  if (typed) date!.value = typed;
  dispose = hydrate(() => <Story />, host);
  flush();
  const local = new Date("2026-10-14T13:30:00.000Z");
  if (typed) local.setDate(15);
  const shown = `10/${local.getDate()}/2026`;
  await expect.poll(() => host.querySelector("input")!.value).toBe(typed ?? shown);
  await expect.poll(() => host.querySelectorAll("input")[1]!.value).not.toBe("");
  await expect.poll(() => new FormData(parent).get("start")).toBe(sent ?? local.toISOString());
});

test("a phone number typed before the page hydrated is read", async () => {
  const Story = composeStories(phoneField).Playground as (props: {
    onValueChange: (value: string) => void;
  }) => JSX.Element;
  const host = await served("./phone-field/phone-field.stories.tsx", "Playground");
  const input = host.querySelector("input")!;
  input.value = "4155552671";
  const onValueChange = vi.fn();
  dispose = hydrate(() => <Story onValueChange={onValueChange} />, host);
  flush();
  await expect.poll(() => input.value).toBe("(415) 555-2671");
  expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["+14155552671"]);
});

test("a country is named in the language of the browser, not of the server", async () => {
  const Story = composeStories(phoneField).Playground;
  const host = await served("./phone-field/phone-field.stories.tsx", "Playground");
  const button = host.querySelector("button")!;
  expect(button.ariaLabel).toBe("Country: US, US");
  dispose = hydrate(() => <Story />, host);
  flush();
  await expect.poll(() => button.ariaLabel).toContain("United States");
});

test("a grouped number typed before the page hydrated is read", async () => {
  const Story = composeStories(textField).Grouped as unknown as (props: {
    onValueChange: (value: string) => void;
  }) => JSX.Element;
  const host = await served("./text-field/text-field.stories.tsx", "Grouped");
  const input = host.querySelector("input")!;
  input.value = "GB29NWBK6016";
  const onValueChange = vi.fn();
  dispose = hydrate(() => <Story onValueChange={onValueChange} />, host);
  flush();
  await expect.poll(() => input.value).toBe("GB29 NWBK 6016");
  expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["GB29NWBK6016"]);
});

test("a hydrated page header moves no focus", async () => {
  const other = document.body.appendChild(document.createElement("div"));
  onTestFinished(render(() => <PageHeader title="Earlier" />, other));
  flush();
  const Story = composeStories(pageHeader).EveryPart as (props: { focus: boolean }) => JSX.Element;
  const host = await served("./page-header/page-header.stories.tsx", "EveryPart");
  dispose = hydrate(() => <Story focus />, host);
  flush();
  await new Promise((resolve) => setTimeout(resolve));
  expect(document.activeElement).toBe(document.body);
});

test("a password cannot be sent before the page has hydrated", async () => {
  const Story = composeStories(signIn).OneScreen as () => JSX.Element;
  const host = await served("./sign-in/sign-in.stories.tsx", "OneScreen");
  const submit = () => host.querySelector<HTMLButtonElement>("[type=submit]")!;
  expect(submit().disabled).toBe(true);
  dispose = hydrate(() => <Story />, host);
  flush();
  await expect.poll(() => submit().disabled).toBe(false);
});

test("a relative time shows its absolute form until it has hydrated", async () => {
  const Story = composeStories(times).HowLongAgo as () => JSX.Element;
  const host = await served("./time/time.stories.tsx", "HowLongAgo");
  const text = () => host.querySelector("time")!.textContent;
  expect(text()).not.toBe("3 days ago");
  const reports = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
  dispose = hydrate(() => <Story />, host);
  flush();
  await expect.poll(text).toBe("3 days ago");
  expect(reports.flatMap((spy) => spy.mock.calls.map(String))).toEqual([]);
});

test("a date takes the person's language when the server wrote another", async () => {
  const Story = composeStories(times).Playground as () => JSX.Element;
  const host = await served("./time/time.stories.tsx", "Playground");
  const time = () => host.querySelector("time")!;
  const expected = { text: time().textContent, title: time().title };
  time().textContent = "14 janv. 2027";
  time().title = "jeudi 14 janvier 2027";
  dispose = hydrate(() => <Story />, host);
  flush();
  await expect.poll(() => time().textContent).toBe(expected.text);
  expect(time().title).toBe(expected.title);
});

test("a form keeps what the person entered before it hydrated", async () => {
  const Story = composeStories(form).Playground as unknown as (props: {
    onSave: () => void;
  }) => JSX.Element;
  const host = await served("./form/form.stories.tsx", "Playground");
  const root = host.querySelector("form")!;
  const control = (name: string) => root.querySelector<HTMLInputElement>(`[name="${name}"]`)!;
  const submit = root.querySelector<HTMLButtonElement>("[type=submit]")!;
  expect(root.noValidate).toBe(false);
  expect(submit.disabled).toBe(true);
  expect(control("text")).toMatchObject({ required: true, minLength: 10 });
  control("email").value = "ada@example.com";
  control("topic").value = "Deliveries";
  control("text").value = "The parcel is late.";
  control("copy").click();
  const onSave = vi.fn();
  dispose = hydrate(() => <Story onSave={onSave} />, host);
  flush();
  await expect.poll(() => submit.disabled).toBe(false);
  expect(root.noValidate).toBe(true);
  submit.click();
  await expect
    .poll(() => onSave.mock.calls[0]?.[0])
    .toEqual({
      email: "ada@example.com",
      topic: "Deliveries",
      text: "The parcel is late.",
      copy: true,
    });
  expect(control("copy").checked).toBe(true);
  expect(control("topic").value).toBe("Deliveries");
});

test("a form that saves on change keeps the choices made before it hydrated", async () => {
  const Story = composeStories(form).SavesOnChange as unknown as (props: {
    onSave: (values: unknown) => void;
  }) => JSX.Element;
  const host = await served("./form/form.stories.tsx", "SavesOnChange");
  const box = (value: string) => host.querySelector<HTMLInputElement>(`[value="${value}"]`)!;
  box("Sunday").click();
  box("Comments").click();
  box("New members").click();
  host.querySelector<HTMLInputElement>("[role=switch]")!.click();
  const onSave = vi.fn();
  dispose = hydrate(() => <Story onSave={onSave} />, host);
  flush();
  await expect
    .poll(() => onSave.mock.calls.at(-1)?.[0])
    .toEqual({ workspace: "Northwind", week: "Sunday", digest: true, events: ["New members"] });
  const entries = [...new FormData(host.querySelector("form")!)];
  expect(entries).toEqual([
    ["workspace", "Northwind"],
    ["week", "Sunday"],
    ["digest", "on"],
    ["events", "New members"],
  ]);
});

test("a form keeps the cells that the app draws, with the text typed before it hydrated", async () => {
  const Story = composeStories(form).ControlsInRows as unknown as (props: {
    onSave: (values: unknown) => void;
  }) => JSX.Element;
  const host = await served("./form/form.stories.tsx", "ControlsInRows");
  host.querySelector<HTMLInputElement>('[name="stops.1.city"]')!.value = "Mumbai";
  const onSave = vi.fn();
  dispose = hydrate(() => <Story onSave={onSave} />, host);
  flush();
  host.querySelector("form")!.requestSubmit();
  await expect
    .poll(() => onSave.mock.calls[0]?.[0])
    .toEqual({
      stops: [
        { city: "Pune", night: true },
        { city: "Mumbai", night: false },
      ],
    });
});

test("a form keeps what was typed into the app's own controls before it hydrated", async () => {
  const Story = composeStories(form).RicherControls as unknown as (props: {
    onSave: (values: unknown, context: { changed: readonly string[] }) => void;
  }) => JSX.Element;
  const host = await served("./form/form.stories.tsx", "RicherControls");
  const secret = host.querySelector<HTMLInputElement>('[name="secret"]')!;
  secret.value = "correct horse";
  host.querySelector<HTMLInputElement>('[name="label"]')!.value = "web-2";
  const onSave = vi.fn();
  dispose = hydrate(() => <Story onSave={onSave} />, host);
  flush();
  expect(secret.value).toBe("correct horse");
  host.querySelector("form")!.requestSubmit();
  await expect
    .poll(() => onSave.mock.calls[0]?.[0])
    .toEqual({
      label: "web-2",
      region: "Mumbai",
      storage: 1200,
      starts: "2026-10-14T13:30:00Z",
      secret: "correct horse",
    });
  expect(onSave.mock.calls[0]![1].changed).toEqual(["label", "secret"]);
});

test("a form from a server in another time zone shows and keeps the person's own time", async () => {
  const path = "./form/form.stories.tsx";
  const Story = composeStories(form).ListOfRows as unknown as (props: {
    onSave: (values: unknown) => void;
  }) => JSX.Element;
  const { script, html } = await commands.renderStoryOnServer(
    path,
    "ListOfRows",
    "Pacific/Kiritimati",
  );
  document.body.append(document.createRange().createContextualFragment(script));
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  const time = host.querySelector<HTMLInputElement>("[type=datetime-local]")!;
  expect(time.value).toBe("2026-10-14T20:30");
  const onSave = vi.fn();
  dispose = hydrate(() => <Story onSave={onSave} />, host);
  flush();
  const sent = "2026-10-14T06:30:00Z";
  await expect.poll(() => new Date(time.value).getTime()).toBe(Date.parse(sent));
  host.querySelector("form")!.requestSubmit();
  await expect.poll(() => onSave.mock.calls[0]?.[0]).toMatchObject({ leaves: sent });
});

test("a job tray shows the jobs kept in this browser once it has hydrated", async () => {
  const Story = composeStories(jobTray).Empty as unknown as () => JSX.Element;
  const host = await served("./job-tray/job-tray.stories.tsx", "Empty");
  const trigger = host.querySelector(".culmen-job-tray__trigger")!;
  expect(trigger.textContent).toBe("Background work");
  localStorage.setItem(
    "culmen-story-jobs",
    JSON.stringify([{ id: "a", title: "Export", status: "failed", startedAt: 1, endedAt: 2 }]),
  );
  onTestFinished(() => localStorage.removeItem("culmen-story-jobs"));
  const reports = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
  onTestFinished(() => void vi.restoreAllMocks());
  dispose = hydrate(() => <Story />, host);
  flush();
  await expect.poll(() => trigger.textContent).toContain("1 failed");
  expect(host.querySelector(".culmen-job-tray__trigger")).toBe(trigger);
  expect(reports.flatMap((spy) => spy.mock.calls.map(String))).toEqual([]);
});
