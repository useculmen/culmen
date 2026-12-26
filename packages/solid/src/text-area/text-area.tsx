import { createEffect, createSignal, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { textAreaMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import { setRefusal } from "@culmen/core/controls";
import type spec from "@culmen/core/specs/text-area";
import { Field } from "../field/field.tsx";
import { callHandler, createResetEffect, createTextChange, textChangeKeys } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";

type TextAreaSpecProps = SpecProps<typeof spec>;

export type TextAreaSize = NonNullable<TextAreaSpecProps["size"]>;

export interface TextAreaProps
  extends
    TextAreaSpecProps,
    Omit<
      JSX.TextareaHTMLAttributes<HTMLTextAreaElement>,
      keyof TextAreaSpecProps | "value" | "children"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  value?: string;
  defaultValue?: string;
  characterLimit?: number;
  submitShortcut?: "mod+enter";
  onValueChange?: (value: string, details: ChangeDetails) => void;
}

const announceDelay = 1000;

const submitForm = (form: HTMLFormElement | null) => {
  const button = [...(form?.elements ?? [])].find(
    (element): element is HTMLButtonElement | HTMLInputElement =>
      element.matches("button, input") && (element as HTMLButtonElement).type === "submit",
  );
  if (button) button.click();
  else form?.requestSubmit();
};

export function TextArea(props: TextAreaProps) {
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false, grow: false } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "required",
    "disabled",
    "invalid",
    "grow",
    "characterLimit",
    "label",
    "description",
    "error",
    "class",
    "submitShortcut",
    "onKeyDown",
    ...textChangeKeys,
  );
  const text = createTextChange(merged);
  const { t } = useMessages(textAreaMessages);
  const [typed, setTyped] = createSignal<string>();
  const [announced, setAnnounced] = createSignal("");
  let area!: HTMLTextAreaElement;
  const limit = () => (Number.isFinite(merged.characterLimit) ? merged.characterLimit : undefined);
  const left = () =>
    limit() === undefined
      ? undefined
      : limit()! -
        (merged.value ?? typed() ?? merged.defaultValue ?? "").replaceAll(/\r\n?/g, "\n").length;
  const countOf = (count: number) =>
    count < 0 ? t("textArea.over", { count: -count }) : t("textArea.left", { count });
  const given = () => ({ value: merged.value, defaultValue: merged.defaultValue });
  const follow = ({ value, defaultValue }: ReturnType<typeof given>) => {
    if (value !== undefined) area.value = value;
    setTyped((before) =>
      before === undefined && area.value === (defaultValue ?? "") ? undefined : area.value,
    );
  };
  createEffect(given, (next) => follow(next));
  createResetEffect(
    () => area,
    () => follow(given()),
  );
  createEffect(left, (count) => {
    if (count === undefined) return;
    setRefusal(area, count < 0 ? countOf(count) : "");
    return () => setRefusal(area, "");
  });
  createEffect(
    () => {
      const count = left();
      const isNear = count !== undefined && count <= limit()! / 5;
      return typed() !== undefined && isNear ? countOf(count) : "";
    },
    (next) => {
      const timer = setTimeout(() => setAnnounced(next), announceDelay);
      return () => clearTimeout(timer);
    },
  );
  return (
    <Field
      class={merged.class}
      control={rest}
      label={merged.label}
      description={merged.description}
      error={merged.error}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid}
    >
      {(control) => (
        <>
          <textarea
            {...rest}
            {...control}
            {...text.given()}
            ref={area}
            aria-describedby={
              [left() === undefined ? [] : `${control.id}-count`, control["aria-describedby"] ?? []]
                .flat()
                .join(" ") || undefined
            }
            data-grow={merged.grow ? "" : undefined}
            class="culmen-text-area"
            data-size={merged.size}
            onBeforeInput={text.onBeforeInput}
            onInput={(event) => {
              text.onInput(event);
              setTyped(event.currentTarget.value);
            }}
            onKeyDown={(event) => {
              callHandler(merged.onKeyDown, event);
              if (merged.submitShortcut === undefined || event.defaultPrevented) return;
              if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.isComposing)
                return;
              event.preventDefault();
              if (!event.repeat) submitForm(event.currentTarget.form);
            }}
          />
          <Show when={left() !== undefined}>
            <p
              class="culmen-text-area__count"
              id={`${control.id}-count`}
              data-over={left()! < 0 ? "" : undefined}
            >
              {countOf(left()!)}
            </p>
            <p
              class="culmen-text-area__status"
              role="status"
              ref={createSpeaker(() => ({ level: "quiet" }))}
            >
              {announced()}
            </p>
          </Show>
        </>
      )}
    </Field>
  );
}
