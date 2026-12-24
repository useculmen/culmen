import { createSignal, createUniqueId, flush, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  signaturePadMessages,
  signatureSize,
  signatureSvg,
  strokePath,
  withoutLastStroke,
  type ChangeDetails,
  type Signature,
  type SpecProps,
  type StrokePoint,
} from "@culmen/core";
import type spec from "@culmen/core/specs/signature-pad";
import { Button } from "../button/button.tsx";
import { changeFrom, createResetEffect } from "../change.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { createHelp } from "../help.ts";
import { useMessages } from "../locale/locale.tsx";

type SignaturePadSpecProps = SpecProps<typeof spec>;

export interface SignaturePadProps
  extends
    SignaturePadSpecProps,
    Omit<
      JSX.FieldsetHTMLAttributes<HTMLFieldSetElement>,
      keyof SignaturePadSpecProps | "children"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  name?: string;
  value?: Signature | null;
  defaultValue?: Signature | null;
  onValueChange?: (value: Signature | null, details: ChangeDetails) => void;
}

type InkEvent = PointerEvent & { currentTarget: SVGSVGElement };

export function SignaturePad(props: SignaturePadProps) {
  const { t } = useMessages(signaturePadMessages);
  const merged = merge({ required: false, disabled: false, invalid: false } as const, props);
  const rest = omit(
    merged,
    "required",
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "class",
  );
  const id = createUniqueId();
  const help = createHelp(id, merged);
  const [kept, setKept] = createSignal<Signature | null>();
  const [mode, setMode] = createSignal<Signature["type"]>();
  const value = () => {
    if (merged.value !== undefined) return merged.value;
    const own = kept();
    return own === undefined ? (merged.defaultValue ?? null) : own;
  };
  const isTyping = () => (mode() ?? value()?.type) === "typed";
  const drawn = () => {
    const current = value();
    return current?.type === "drawn" ? current.path : "";
  };
  const typed = () => {
    const current = value();
    return current?.type === "typed" ? current.text : "";
  };
  const submitted = () => {
    const current = value();
    return current === null ? "" : signatureSvg(current);
  };
  let root!: HTMLFieldSetElement;
  let live!: SVGPathElement;
  let text: HTMLInputElement | undefined;
  let points: StrokePoint[] = [];
  let pointer: number | undefined;

  const startInk = () => {
    pointer = undefined;
    points = [];
  };
  const focusField = () => (isTyping() ? text : root.querySelector("button"))?.focus();

  createResetEffect(
    () => root,
    () => {
      setKept(undefined);
      setMode(undefined);
    },
  );

  const change = (next: Signature | null, reason: string, event: Event) => {
    const details = changeFrom(reason, event);
    merged.onValueChange?.(next, details);
    if (!details.canceled) setKept(next);
    return !details.canceled;
  };

  const add = (event: InkEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    const moves = event.getCoalescedEvents?.() ?? [];
    for (const { clientX, clientY } of moves.length > 0 ? moves : [event])
      points.push({
        x: ((clientX - box.left) / box.width) * signatureSize.width,
        y: ((clientY - box.top) / box.height) * signatureSize.height,
      });
    live.setAttribute("d", strokePath(points));
  };

  const drop = () => {
    pointer = undefined;
    points = [];
    live.removeAttribute("d");
  };

  return (
    <fieldset
      {...rest}
      ref={root}
      class={["culmen-signature-pad", merged.class]}
      aria-labelledby={`${id}-label`}
      aria-describedby={help.describedBy()}
      disabled={merged.disabled}
      data-required={merged.required ? "" : undefined}
      data-disabled={merged.disabled ? "" : undefined}
      data-invalid={merged.invalid ? "" : undefined}
    >
      <legend class="culmen-signature-pad__label" id={`${id}-label`}>
        {merged.label}
      </legend>
      <Show when={help.description() !== undefined}>
        <p class="culmen-signature-pad__description" id={`${id}-description`}>
          {help.description()}
        </p>
      </Show>
      <div class="culmen-signature-pad__surface">
        <Show
          when={isTyping()}
          fallback={
            <>
              <svg
                ref={startInk}
                class="culmen-signature-pad__ink"
                viewBox={`0 0 ${signatureSize.width} ${signatureSize.height}`}
                role="img"
                aria-label={t(drawn() === "" ? "signaturePad.empty" : "signaturePad.signed")}
                onPointerDown={(event) => {
                  if (root.matches(":disabled") || pointer !== undefined || event.button !== 0)
                    return;
                  pointer = event.pointerId;
                  event.currentTarget.setPointerCapture(pointer);
                  add(event);
                }}
                onPointerMove={(event) => {
                  if (event.pointerId === pointer) add(event);
                }}
                onPointerUp={(event) => {
                  if (event.pointerId !== pointer) return;
                  change(
                    { type: "drawn", path: drawn() + strokePath(points) },
                    "stroke-end",
                    event,
                  );
                  flush();
                  drop();
                }}
                onPointerCancel={(event) => {
                  if (event.pointerId === pointer) drop();
                }}
              >
                <path d={drawn() || undefined} />
                <path ref={live} />
              </svg>
              <Show when={drawn() === ""}>
                <span class="culmen-signature-pad__prompt" aria-hidden="true">
                  {t("signaturePad.prompt")}
                </span>
              </Show>
            </>
          }
        >
          <input
            ref={text}
            class="culmen-signature-pad__text"
            type="text"
            autocomplete="name"
            placeholder={t("signaturePad.name")}
            aria-label={t("signaturePad.name")}
            aria-invalid={merged.invalid ? "true" : undefined}
            value={typed()}
            onKeyDown={ignoreHeldEnter}
            onInput={(event) => {
              const next = event.currentTarget.value;
              setMode("typed");
              change(
                next.trim() === "" ? null : { type: "typed", text: next },
                "input-change",
                event,
              );
              flush();
              if (event.currentTarget.value !== typed()) event.currentTarget.value = typed();
            }}
          />
        </Show>
        <input
          class="culmen-signature-pad__value"
          type="text"
          tabindex="-1"
          aria-hidden="true"
          name={merged.name}
          form={merged.form}
          value={submitted()}
          required={merged.required}
          onFocus={focusField}
        />
      </div>
      <div class="culmen-signature-pad__actions" onKeyDown={ignoreHeldEnter}>
        <Button
          variant="ghost"
          size="sm"
          onClick={(event) => {
            const next = isTyping() ? "drawn" : "typed";
            if (value() !== null && !change(null, "mode-press", event)) return;
            setMode(next);
            flush();
            if (next === "typed") text?.focus();
          }}
        >
          {t(isTyping() ? "signaturePad.draw" : "signaturePad.type")}
        </Button>
        <Show when={drawn() !== ""}>
          <Button
            variant="ghost"
            size="sm"
            onClick={(event) => {
              const path = withoutLastStroke(drawn());
              change(path === "" ? null : { type: "drawn", path }, "undo-press", event);
              flush();
              if (drawn() === "") focusField();
            }}
          >
            {t("signaturePad.undo")}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(event) => {
              change(null, "clear-press", event);
              flush();
              focusField();
            }}
          >
            {t("signaturePad.clear")}
          </Button>
        </Show>
      </div>
      <Show when={help.error() !== undefined}>
        <p class="culmen-signature-pad__error" id={`${id}-error`}>
          {help.error()}
        </p>
      </Show>
    </fieldset>
  );
}
