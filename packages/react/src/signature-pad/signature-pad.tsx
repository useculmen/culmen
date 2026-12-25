"use client";

import {
  signaturePadMessages,
  signatureSize,
  signatureSvg,
  strokePath,
  withoutLastStroke,
  type Signature,
  type StrokePoint,
} from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type InputEvent,
  type PointerEvent,
} from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useFormReset } from "../form-reset.ts";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import type { SignaturePadProps } from "./types.ts";

const ignoreInput = () => {};

const pathOf = (value: Signature | null) => (value?.type === "drawn" ? value.path : "");

const nameOf = (value: Signature | null) => (value?.type === "typed" ? value.text : "");

interface InkProps {
  path: string;
  label: string;
  onStroke: (path: string, event: Event) => void;
}

function Ink({ path, label, onStroke }: InkProps) {
  const live = useRef<SVGPathElement>(null);
  const pointer = useRef<number>(undefined);
  const points = useRef<StrokePoint[]>([]);

  const add = ({ currentTarget, nativeEvent }: PointerEvent) => {
    const box = currentTarget.getBoundingClientRect();
    const moves = nativeEvent.getCoalescedEvents?.() ?? [];
    for (const { clientX, clientY } of moves.length > 0 ? moves : [nativeEvent])
      points.current.push({
        x: ((clientX - box.left) / box.width) * signatureSize.width,
        y: ((clientY - box.top) / box.height) * signatureSize.height,
      });
    live.current!.setAttribute("d", strokePath(points.current));
  };

  const drop = () => {
    pointer.current = undefined;
    points.current = [];
    live.current?.removeAttribute("d");
  };

  return (
    <svg
      className="culmen-signature-pad__ink"
      viewBox={`0 0 ${signatureSize.width} ${signatureSize.height}`}
      role="img"
      aria-label={label}
      onPointerDown={(event) => {
        const pad = event.currentTarget;
        if (
          pad.closest("fieldset")!.matches(":disabled") ||
          pointer.current !== undefined ||
          event.button !== 0
        )
          return;
        pointer.current = event.pointerId;
        pad.setPointerCapture(event.pointerId);
        add(event);
      }}
      onPointerMove={(event) => {
        if (event.pointerId === pointer.current) add(event);
      }}
      onPointerUp={(event) => {
        if (event.pointerId !== pointer.current) return;
        const stroke = strokePath(points.current);
        const line = live.current!;
        flushSync(() => onStroke(path + stroke, event.nativeEvent));
        line.removeAttribute("d");
        drop();
      }}
      onPointerCancel={(event) => {
        if (event.pointerId === pointer.current) drop();
      }}
    >
      <path d={path || undefined} />
      <path ref={live} />
    </svg>
  );
}

export function SignaturePad({
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  name,
  form,
  value: given,
  defaultValue = null,
  onValueChange,
  className,
  ref,
  ...rest
}: SignaturePadProps) {
  const { t } = useMessages(signaturePadMessages);
  const id = useId();
  const [kept, setKept] = useState<Signature | null>();
  const [mode, setMode] = useState<Signature["type"]>();
  const root = useRef<HTMLFieldSetElement>(null);
  const text = useRef<HTMLInputElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const chosen = kept === undefined ? defaultValue : kept;
  const value = given === undefined ? chosen : given;
  const latest = useRef(value);
  useLayoutEffect(() => {
    latest.current = value;
  }, [value]);
  const path = pathOf(value);
  const isTyping = (mode ?? value?.type) === "typed";
  const descriptionId = present(description) ? `${id}-description` : undefined;
  const errorId = present(error) ? `${id}-error` : undefined;

  const focusField = () => (text.current ?? root.current?.querySelector("button"))?.focus();

  useFormReset(root, () => {
    setKept(undefined);
    setMode(undefined);
  });

  const change = (next: Signature | null, reason: string, event: Event) => {
    const details = changeFrom(reason, event);
    onValueChange?.(next, details);
    if (given === undefined && !details.canceled) setKept(next);
    return !details.canceled;
  };

  const type = (event: InputEvent<HTMLInputElement>) => {
    const field = event.currentTarget;
    const next = field.value;
    flushSync(() => {
      setMode("typed");
      change(
        next.trim() === "" ? null : { type: "typed", text: next },
        "input-change",
        event.nativeEvent,
      );
    });
    const shown = nameOf(latest.current);
    if (field.value !== shown) field.value = shown;
  };

  return (
    <fieldset
      {...rest}
      ref={attach}
      form={form}
      className={classes("culmen-signature-pad", className)}
      aria-labelledby={`${id}-label`}
      aria-describedby={classes(descriptionId, errorId, rest["aria-describedby"]) || undefined}
      disabled={disabled}
      data-required={required ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      data-invalid={invalid ? "" : undefined}
    >
      <legend className="culmen-signature-pad__label" id={`${id}-label`}>
        {label}
      </legend>
      {descriptionId && (
        <p className="culmen-signature-pad__description" id={descriptionId}>
          {description}
        </p>
      )}
      <div className="culmen-signature-pad__surface">
        {isTyping ? (
          <input
            ref={text}
            className="culmen-signature-pad__text"
            type="text"
            autoComplete="name"
            placeholder={t("signaturePad.name")}
            aria-label={t("signaturePad.name")}
            aria-invalid={invalid ? "true" : undefined}
            value={nameOf(value)}
            onKeyDown={ignoreHeldEnter}
            onInput={type}
          />
        ) : (
          <>
            <Ink
              path={path}
              label={t(path === "" ? "signaturePad.empty" : "signaturePad.signed")}
              onStroke={(next, event) => change({ type: "drawn", path: next }, "stroke-end", event)}
            />
            {path === "" && (
              <span className="culmen-signature-pad__prompt" aria-hidden="true">
                {t("signaturePad.prompt")}
              </span>
            )}
          </>
        )}
        <input
          key={value === null ? "empty" : "signed"}
          className="culmen-signature-pad__value"
          type="text"
          tabIndex={-1}
          aria-hidden="true"
          name={name}
          form={form}
          {...(value !== null && { value: signatureSvg(value), onInput: ignoreInput })}
          required={required}
          onFocus={focusField}
        />
      </div>
      <div className="culmen-signature-pad__actions" onKeyDown={ignoreHeldEnter}>
        <Button
          variant="ghost"
          size="sm"
          onClick={(event) => {
            flushSync(() => {
              if (value !== null && !change(null, "mode-press", event.nativeEvent)) return;
              setMode(isTyping ? "drawn" : "typed");
            });
            if (!isTyping) text.current?.focus();
          }}
        >
          {t(isTyping ? "signaturePad.draw" : "signaturePad.type")}
        </Button>
        {path !== "" && (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={(event) => {
                const next = withoutLastStroke(path);
                flushSync(() =>
                  change(
                    next === "" ? null : { type: "drawn", path: next },
                    "undo-press",
                    event.nativeEvent,
                  ),
                );
                if (pathOf(latest.current) === "") focusField();
              }}
            >
              {t("signaturePad.undo")}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={(event) => {
                flushSync(() => change(null, "clear-press", event.nativeEvent));
                focusField();
              }}
            >
              {t("signaturePad.clear")}
            </Button>
          </>
        )}
      </div>
      {errorId && (
        <p className="culmen-signature-pad__error" id={errorId}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
