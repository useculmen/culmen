import type { ChangeDetails } from "@culmen/core";
import { act, type ReactNode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { beforeEach, describe, expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { Checkbox } from "./checkbox/checkbox.tsx";
import { CheckboxGroup } from "./checkbox-group/checkbox-group.tsx";
import { NativeSelect } from "./native-select/native-select.tsx";
import { PhoneField } from "./phone-field/phone-field.tsx";
import { PromptInput } from "./prompt-input/prompt-input.tsx";
import { RadioGroup } from "./radio-group/radio-group.tsx";
import { RangeSlider } from "./range-slider/range-slider.tsx";
import { Slider } from "./slider/slider.tsx";
import { mountWith } from "./story-support/mount.tsx";
import { Switch } from "./switch/switch.tsx";
import { TextArea } from "./text-area/text-area.tsx";
import { TextField } from "./text-field/text-field.tsx";

let form: HTMLFormElement;

beforeEach(() => {
  form = document.body.appendChild(document.createElement("form"));
  return () => form.remove();
});

const sent = () => new FormData(form).getAll("n");
const own = { label: "Choice", name: "n" };

const show = <T,>(first: T, view: (given: T) => ReactNode) => {
  const { dispose, set } = mountWith(first, view, form);
  onTestFinished(dispose);
  return set;
};

const reset = async () => {
  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 10));
};

const box = (value: string) => form.querySelector<HTMLInputElement>(`[value="${value}"]`)!;

const enterValue = (input: HTMLInputElement, value: string) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
};

const hydrate = async (
  view: (invalid: boolean) => ReactNode,
  enter: () => void,
  host: HTMLElement = form,
) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host.innerHTML = renderToString(view(false));
  enter();
  const root = await act(async () => hydrateRoot(host, view(false)));
  await act(async () => root.render(view(true)));
  onTestFinished(async () => {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  });
};

describe("what a person enters before React hydrates", () => {
  test("stays in PromptInput, and is sent", async () => {
    const host = document.createElement("div");
    form.replaceWith(host);
    onTestFinished(() => host.remove());
    const field = () => host.querySelector("textarea")!;
    const onSubmit = vi.fn();
    await hydrate(
      () => <PromptInput aria-label="Message" defaultValue="a" onSubmit={onSubmit} />,
      () => {
        field().value = "b";
      },
      host,
    );
    expect(field().value).toBe("b");
    field().focus();
    await act(async () => userEvent.keyboard("{Enter}"));
    expect(onSubmit.mock.lastCall![0]).toBe("b");
  });

  test.each<[string, (invalid: boolean) => ReactNode, () => void]>([
    [
      "RadioGroup",
      (invalid) => (
        <RadioGroup {...own} items={["a", "b"]} defaultValue="a" invalid={invalid} required />
      ),
      () => box("b").click(),
    ],
    [
      "CheckboxGroup",
      (invalid) => <CheckboxGroup {...own} items={["a", "b"]} invalid={invalid} required />,
      () => box("b").click(),
    ],
    [
      "NativeSelect",
      (invalid) => <NativeSelect {...own} items={["a", "b"]} invalid={invalid} />,
      () => {
        form.querySelector("select")!.value = "b";
      },
    ],
    [
      "TextArea",
      (invalid) => <TextArea {...own} defaultValue="a" invalid={invalid} />,
      () => {
        form.querySelector("textarea")!.value = "b";
      },
    ],
  ])("stays in %s", async (_name, view, enter) => {
    await hydrate(view, enter);
    expect(sent()).toEqual(["b"]);
    expect(form.checkValidity()).toBe(true);
  });

  test("is read by TextField with groups", async () => {
    await hydrate(
      (invalid) => <TextField {...own} groups={4} defaultValue="1" invalid={invalid} />,
      () => {
        form.querySelector("input")!.value = "12345678";
      },
    );
    await expect.poll(() => form.querySelector("input")!.value).toBe("1234 5678");
    expect(sent()).toEqual(["12345678"]);
  });

  test("is read by PhoneField", async () => {
    await hydrate(
      (invalid) => (
        <PhoneField
          {...own}
          defaultCountry="US"
          numbers={() => import("libphonenumber-js/min")}
          invalid={invalid}
        />
      ),
      () => {
        form.querySelector("input")!.value = "4155552671";
      },
    );
    await expect.poll(sent).toEqual(["+14155552671"]);
    expect(form.querySelector("input")!.value).toBe("(415) 555-2671");
  });

  test("counts in TextArea", async () => {
    await hydrate(
      (invalid) => <TextArea {...own} characterLimit={5} invalid={invalid} />,
      () => {
        form.querySelector("textarea")!.value = "abcdefgh";
      },
    );
    expect(sent()).toEqual(["abcdefgh"]);
    expect(form.checkValidity()).toBe(false);
    expect(form.textContent).toContain("3 characters too many");
  });
});

const countryField = () => (
  <PhoneField {...own} numbers={() => import("libphonenumber-js/min")} defaultCountry="US" />
);

test("a country is named in the language of the browser, not of the server", async () => {
  expect(renderToString(countryField())).toContain('aria-label="Country: US, US"');
  await hydrate(countryField, () => {});
  expect(form.querySelector("button")!.ariaLabel).toBe("Country: United States, US");
});

test("a Slider and a RangeSlider show what a person set before React hydrates", async () => {
  await hydrate(
    (invalid) => (
      <>
        <Slider {...own} locale="en-US" invalid={invalid} />
        <RangeSlider {...own} locale="en-US" defaultValue={[20, 80]} invalid={invalid} />
      </>
    ),
    () => {
      const [volume, start] = form.querySelectorAll("input");
      volume!.value = "10";
      start!.value = "30";
    },
  );
  expect(sent()).toEqual(["10", "30", "80"]);
  expect([...form.querySelectorAll("output")].map((output) => output.textContent)).toEqual([
    "10",
    "30–80",
  ]);
});

test("a RangeSlider goes back to its default on a reset and stays inside new limits", async () => {
  const set = show(100, (max) => (
    <RangeSlider {...own} locale="en-US" max={max} defaultValue={[20, 80]} />
  ));
  const output = form.querySelector("output")!;
  form.querySelector("input")!.focus();
  await userEvent.keyboard("{Home}");
  expect(output.textContent).toBe("0–80");
  await reset();
  await expect.poll(() => output.textContent).toBe("20–80");
  set(50);
  expect(sent()).toEqual(["20", "50"]);
  expect(output.textContent).toBe("20–50");
});

test("a RangeSlider keeps both changes that one handler makes", async () => {
  const onValueChange = vi.fn();
  show(null, () => (
    <>
      <button
        type="button"
        onClick={() => {
          const [start, end] = form.querySelectorAll("input");
          enterValue(start!, "40");
          enterValue(end!, "60");
        }}
      >
        Middle
      </button>
      <RangeSlider {...own} defaultValue={[20, 80]} onValueChange={onValueChange} />
    </>
  ));
  await userEvent.click(form.querySelector("button")!);
  expect(sent()).toEqual(["40", "60"]);
  expect(onValueChange.mock.lastCall![0]).toEqual([40, 60]);
});

describe("NativeSelect items", () => {
  test("keep what is chosen when one is added in front", () => {
    const set = show(["a", "b"], (items) => <NativeSelect {...own} items={items} />);
    set(["z", "a", "b"]);
    expect(sent()).toEqual(["a"]);
  });

  test("do not bring back a choice that was gone", async () => {
    const set = show(["a", "b"], (items) => <NativeSelect {...own} items={items} />);
    await userEvent.selectOptions(form.querySelector("select")!, "b");
    set(["a"]);
    set(["a", "b"]);
    expect(sent()).toEqual(["a"]);
  });

  test("have one to show after a reset when the default is gone", async () => {
    const set = show(["a", "b"], (items) => (
      <NativeSelect {...own} items={items} defaultValue="b" />
    ));
    set(["a", "c"]);
    await reset();
    expect(sent()).toEqual(["a"]);
  });
});

test("an app's own onChange on NativeSelect sees the option that a refusal keeps", async () => {
  const seen: string[] = [];
  show(null, () => (
    <NativeSelect
      {...own}
      items={["a", "b"]}
      onValueChange={(_value, details) => details.cancel()}
      onChange={(event) => seen.push(event.currentTarget.value)}
    />
  ));
  await userEvent.selectOptions(form.querySelector("select")!, "b");
  expect(seen).toEqual(["a"]);
  expect(sent()).toEqual(["a"]);
});

test("CheckboxGroup keeps every pick that one handler makes", async () => {
  const onValueChange = vi.fn();
  show(null, () => (
    <>
      <button
        type="button"
        onClick={() => {
          for (const input of form.querySelectorAll("input")) input.click();
        }}
      >
        All
      </button>
      <CheckboxGroup {...own} items={["a", "b", "c"]} onValueChange={onValueChange} />
    </>
  ));
  await userEvent.click(form.querySelector("button")!);
  expect(sent()).toEqual(["a", "b", "c"]);
  expect(onValueChange.mock.lastCall![0]).toEqual(["a", "b", "c"]);
});

test.each([
  ["too long", "ok", true, "3 characters left"],
  ["", "too long text", false, "8 characters too many"],
])(
  "TextArea counts a new default after a reset, from '%s' to '%s'",
  async (before, after, isValid, count) => {
    const set = show(before, (text) => (
      <TextArea {...own} defaultValue={text} characterLimit={5} />
    ));
    await userEvent.type(form.querySelector("textarea")!, "abc");
    await reset();
    set(after);
    expect(sent()).toEqual([after]);
    expect(form.checkValidity()).toBe(isValid);
    expect(form.textContent).toContain(count);
  },
);

test("TextArea keeps an empty first line in the page a server sends", () => {
  const page = document.createElement("div");
  page.innerHTML = renderToString(<TextArea {...own} defaultValue={"\nHi"} />);
  expect(page.querySelector("textarea")!.value).toBe("\nHi");
});

test("TextArea without a limit leaves the app's own validity message alone", () => {
  show(null, () => <TextArea {...own} ref={(area) => area?.setCustomValidity("Taken")} />);
  expect(form.querySelector("textarea")!.validationMessage).toBe("Taken");
});

type OnChange = (value: unknown) => void;

test.each<[string, (change: OnChange) => ReactNode]>([
  [
    "Checkbox",
    (change) => (
      <Checkbox name="n" value="a" onCheckedChange={change}>
        On
      </Checkbox>
    ),
  ],
  [
    "Switch",
    (change) => (
      <Switch name="n" value="a" onCheckedChange={change}>
        On
      </Switch>
    ),
  ],
  [
    "CheckboxGroup",
    (change) => <CheckboxGroup {...own} items={["a", "b"]} required onValueChange={change} />,
  ],
])("%s reports the first press after a reset", async (_name, view) => {
  const change = vi.fn();
  show(null, () => view(change));
  await userEvent.click(box("a"));
  await reset();
  await userEvent.click(box("a"));
  expect(change).toHaveBeenCalledTimes(2);
  expect(sent()).toEqual(["a"]);
  expect(form.checkValidity()).toBe(true);
});

test.each<[string, (isOn: boolean) => ReactNode]>([
  [
    "Checkbox",
    (isOn) => (
      <Checkbox name="n" value="a" checked={isOn} onCheckedChange={vi.fn()}>
        On
      </Checkbox>
    ),
  ],
  [
    "Switch",
    (isOn) => (
      <Switch name="n" value="a" checked={isOn} onCheckedChange={vi.fn()}>
        On
      </Switch>
    ),
  ],
])("%s keeps the value of the app through a reset", async (_name, view) => {
  const set = show<boolean>(false, view);
  set(true);
  await reset();
  expect(sent()).toEqual(["a"]);
});

test("a RangeSlider shows a new default that arrives after a reset", async () => {
  const set = show<[number, number]>([20, 80], (range) => (
    <RangeSlider {...own} locale="en-US" defaultValue={range} />
  ));
  await reset();
  set([30, 60]);
  expect(sent()).toEqual(["30", "60"]);
  expect(form.querySelector("output")!.textContent).toBe("30–60");
});

const choose = (value: string) => {
  const select = form.querySelector("select");
  if (!select) return box(value).click();
  select.value = value;
  select.dispatchEvent(new Event("change", { bubbles: true }));
};

test.each<[string, (refuse: (value: string, details: ChangeDetails) => void) => ReactNode]>([
  [
    "RadioGroup",
    (refuse) => (
      <RadioGroup {...own} items={["a", "b", "c"]} defaultValue="a" onValueChange={refuse} />
    ),
  ],
  [
    "NativeSelect",
    (refuse) => <NativeSelect {...own} items={["a", "b", "c"]} onValueChange={refuse} />,
  ],
])(
  "%s goes back to a choice made before hydration when the next is refused",
  async (_name, view) => {
    await hydrate(
      () => view((_value, details) => details.cancel()),
      () => choose("b"),
    );
    await act(async () => choose("c"));
    expect(sent()).toEqual(["b"]);
  },
);

test("NativeSelect does not go back to an option that was gone when a change is refused", async () => {
  let isRefusing = false;
  const set = show(["a", "b", "c"], (items) => (
    <NativeSelect
      {...own}
      items={items}
      onValueChange={(_value, details) => isRefusing && details.cancel()}
    />
  ));
  const select = form.querySelector("select")!;
  await userEvent.selectOptions(select, "b");
  set(["a", "c"]);
  set(["a", "b", "c"]);
  isRefusing = true;
  await userEvent.selectOptions(select, "c");
  expect(sent()).toEqual(["a"]);
});

test("Slider goes back to the last accepted value when one handler makes two changes", async () => {
  show(null, () => (
    <>
      <button
        type="button"
        onClick={() => {
          const input = form.querySelector("input")!;
          enterValue(input, "30");
          enterValue(input, "40");
        }}
      >
        Set
      </button>
      <Slider {...own} onValueChange={(value, details) => value === 40 && details.cancel()} />
    </>
  ));
  await userEvent.click(form.querySelector("button")!);
  expect(sent()).toEqual(["30"]);
  expect(form.querySelector("output")!.textContent).toBe("30");
});
