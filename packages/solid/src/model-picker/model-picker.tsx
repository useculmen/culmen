import { createMemo, createSignal, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { modelPickerMessages, type ChangeDetails, type Model, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/model-picker";
import { callHandler } from "../change.ts";
import { createLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";

type ModelPickerSpecProps = SpecProps<typeof spec>;

export type ModelPickerSize = NonNullable<ModelPickerSpecProps["size"]>;

type Chosen<Multiple extends boolean> = Multiple extends true ? string[] : string | null;

export interface ModelPickerProps<Multiple extends boolean = false>
  extends
    ModelPickerSpecProps,
    Omit<
      JSX.ButtonHTMLAttributes<HTMLButtonElement>,
      keyof ModelPickerSpecProps | "children" | "type" | "value" | "name" | "ref" | "aria-label"
    > {
  "aria-label"?: string | undefined;
  models: readonly Model[];
  multiple?: Multiple | undefined;
  value?: Chosen<Multiple> | undefined;
  defaultValue?: Chosen<Multiple> | undefined;
  onValueChange?: ((value: Chosen<Multiple>, details: ChangeDetails) => void) | undefined;
}

const toList = (value: string | readonly string[] | null | undefined): readonly string[] =>
  typeof value === "string" ? [value] : (value ?? []);

export function ModelPicker<Multiple extends boolean = false>(props: ModelPickerProps<Multiple>) {
  const { locale, t } = useMessages(modelPickerMessages);
  const merged = merge({ size: "md", disabled: false } as const, props);
  const rest = omit(
    merged,
    "size",
    "class",
    "models",
    "multiple",
    "value",
    "defaultValue",
    "onValueChange",
    "aria-label",
  );
  const [own, setOwn] = createSignal<readonly string[]>();
  const list = createLazyMenu(() => import("./model-list.tsx"));
  let button!: HTMLButtonElement;
  const chosen = createMemo(() =>
    toList(props.value === undefined ? (own() ?? props.defaultValue) : props.value),
  );
  const labels = createMemo(() => {
    const byValue = new Map(props.models.map((model) => [model.value, model.label]));
    return chosen().map((value) => byValue.get(value) ?? value);
  });
  const label = () => props["aria-label"] ?? t("modelPicker.label");
  const shown = () =>
    labels().length > 1
      ? t("modelPicker.count", { count: labels().length })
      : (labels()[0] ?? t("modelPicker.choose"));
  const named = () =>
    labels().length > 1
      ? `${shown()}, ${new Intl.ListFormat(locale(), { type: "conjunction" }).format(labels())}`
      : shown();
  const pick = (values: string[], details: ChangeDetails) => {
    props.onValueChange?.(
      (props.multiple ? values : (values[0] ?? null)) as Chosen<Multiple>,
      details,
    );
    if (!details.canceled) setOwn(values);
  };
  return (
    <>
      <button
        {...rest}
        ref={button}
        class={["culmen-model-picker", merged.class]}
        type="button"
        disabled={merged.disabled}
        data-size={merged.size}
        aria-haspopup="listbox"
        aria-expanded={list.trigger["aria-expanded"]}
        aria-label={t("modelPicker.named", { label: label(), models: named() })}
        onPointerEnter={(event) => {
          callHandler(props.onPointerEnter, event);
          list.trigger.onPointerEnter();
        }}
        onFocusIn={(event) => {
          callHandler(props.onFocusIn, event);
          list.trigger.onFocusIn();
        }}
        onFocusOut={(event) => {
          callHandler(props.onFocusOut, event);
          list.trigger.onFocusOut();
        }}
        onClick={(event) => {
          callHandler(props.onClick, event);
          list.trigger.onClick(event);
        }}
        onKeyDown={(event) => {
          callHandler(props.onKeyDown, event);
          list.trigger.onKeyDown(event);
        }}
      >
        <span class="culmen-model-picker__value">{shown()}</span>
      </button>
      <Show when={list.loaded()} keyed>
        {({ ModelList }) => (
          <ModelList
            anchor={button}
            label={label()}
            models={props.models}
            chosen={chosen()}
            multiple={props.multiple ?? false}
            open={list.open() !== null}
            onClose={list.close}
            onPick={pick}
          />
        )}
      </Show>
    </>
  );
}
