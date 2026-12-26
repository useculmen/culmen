import {
  createEffect,
  createMemo,
  createSignal,
  flush,
  merge,
  omit,
  onSettled,
  Show,
} from "solid-js";
import { isServer, type JSX } from "@solidjs/web";
import { sharedConfig } from "solid-js/internal";
import { phoneFieldMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import {
  announceFieldError,
  canFormatTyped,
  createComposition,
  createTextRestore,
  isWritingText,
  writeTyped,
} from "@culmen/core/controls";
import {
  callingCode,
  countryName,
  movePhone,
  phoneProblemText,
  phoneTextIn,
  readHeld,
  readPhone,
  showPhone,
  tidyPhone,
  type PhoneNumbers,
  type PhoneNumbersLoader,
  type PhoneProblem,
  type PhoneReading,
} from "@culmen/core/phone";
import type spec from "@culmen/core/specs/phone-field";
import { callHandler, changeFrom, createResetEffect } from "../change.ts";
import { Field } from "../field/field.tsx";
import { createLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";

type PhoneFieldSpecProps = SpecProps<typeof spec>;

export type PhoneFieldSize = NonNullable<PhoneFieldSpecProps["size"]>;

export interface PhoneFieldProps
  extends
    PhoneFieldSpecProps,
    Omit<
      JSX.InputHTMLAttributes<HTMLInputElement>,
      keyof PhoneFieldSpecProps | "value" | "defaultValue" | "children" | "type" | "name" | "dir"
    > {
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  numbers: PhoneNumbersLoader;
  name?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
  country?: string | null;
  defaultCountry?: string | null;
  onCountryChange?: (country: string | null, details: ChangeDetails) => void;
  countries?: readonly string[];
  onProblemChange?: (problem: PhoneProblem | null) => void;
  countryLabel?: string;
}

export function PhoneField(props: PhoneFieldProps) {
  const { t, locale } = useMessages(phoneFieldMessages);
  const merged = merge(
    { size: "md", required: false, disabled: false, invalid: false } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "required",
    "disabled",
    "invalid",
    "class",
    "label",
    "description",
    "error",
    "numbers",
    "name",
    "value",
    "defaultValue",
    "onValueChange",
    "country",
    "defaultCountry",
    "onCountryChange",
    "countries",
    "onProblemChange",
    "countryLabel",
  );
  const [numbers, setNumbers] = createSignal<PhoneNumbers>();
  const [keptValue, setKeptValue] = createSignal<string>();
  const [keptCountry, setKeptCountry] = createSignal<string | null>();
  const [typed, setTyped] = createSignal<string>();
  const [isUnread, setIsUnread] = createSignal(false);
  const [hasFailed, setHasFailed] = createSignal(false);
  const [isLeft, setIsLeft] = createSignal(false);
  const [isInBrowser, setIsInBrowser] = createSignal(!(isServer || sharedConfig.hydrating));
  let input!: HTMLInputElement;
  let group!: HTMLDivElement;
  let button!: HTMLButtonElement;
  let loading: Promise<PhoneNumbers> | undefined;
  let isPicked = false;
  let isGone = false;
  const composition = createComposition();
  const before = createTextRestore();

  const given = () => merged.value ?? merged.defaultValue ?? "";
  const held = createMemo(() => merged.value ?? keptValue() ?? merged.defaultValue ?? "");
  const country = createMemo(() => {
    if (merged.country !== undefined) return merged.country;
    const kept = keptCountry();
    return kept === undefined ? (merged.defaultCountry ?? null) : kept;
  });
  const text = () => typed() ?? held();
  const reading = createMemo(() => {
    const known = numbers();
    return known && !isUnread() ? readHeld(known, text(), held(), country()) : undefined;
  });
  const problem = createMemo(() => reading()?.problem ?? null);
  const message = createMemo(() => {
    if (isUnread()) return t("phoneField.unchecked");
    const read = reading();
    return read && phoneProblemText(read, t, locale());
  });
  const shownError = () => (isLeft() && (!isUnread() || hasFailed()) ? message() : undefined);

  const place = (next: string) => {
    if (input.value !== next) input.value = next;
    setTyped(next);
  };

  const isFixed = () => merged.country !== undefined;

  const show = (known: PhoneNumbers, value: string, from: string | null, fixed: boolean) => {
    before.forget();
    if (fixed) {
      place(phoneTextIn(known, value, from));
      return;
    }
    const shown = showPhone(known, value, from);
    setKeptCountry(shown.country);
    place(shown.text);
  };

  const change = (value: string, reason: string, event?: Event) => {
    if (value === held()) return true;
    const details = changeFrom(reason, event);
    merged.onValueChange?.(value, details);
    if (!details.canceled) setKeptValue(value);
    return !details.canceled;
  };

  const report = (read: PhoneReading, reason: string, event?: Event) => {
    if (read.country !== null && read.country !== country()) {
      const details = changeFrom(reason, event);
      merged.onCountryChange?.(read.country, details);
      if (!details.canceled) setKeptCountry(read.country);
    }
    change(read.value, reason, event);
  };

  const readNow = (known: PhoneNumbers, event?: Event) => {
    const now = input.value;
    const read = readPhone(known, now, country());
    setTyped(now);
    report(read, "input-change", event);
    flush();
    if (input.value !== now || !canFormatTyped(input, event ?? new Event("input"))) return;
    writeTyped(input, read.text);
    setTyped(input.value);
  };

  const load = () => {
    loading ??= (async () => {
      try {
        const known = await merged.numbers();
        await composition.ended();
        if (isGone) return known;
        setNumbers(() => known);
        setHasFailed(false);
        const wasUnread = isUnread();
        setIsUnread(false);
        if (wasUnread) readNow(known);
        else if (!input.matches(":focus") || input.selectionStart === input.value.length)
          show(known, held(), country(), isFixed());
        else if (!isFixed()) setKeptCountry(showPhone(known, held(), country()).country);
        flush();
        return known;
      } catch (error) {
        loading = undefined;
        setHasFailed(true);
        throw error;
      }
    })();
    return loading;
  };
  const loadSoon = () => void load().catch(() => {});

  const list = createLazyMenu(async () => {
    const [{ CountryList }, known] = await Promise.all([import("./country-list.tsx"), load()]);
    return { CountryList, known };
  });

  createEffect(
    () => ({ isKnown: numbers() !== undefined, value: held() }),
    ({ isKnown, value }) => {
      if (isKnown) return;
      if (input.value !== value) input.value = value;
      setIsUnread(false);
      setTyped(undefined);
      if (value !== "") loadSoon();
    },
    { defer: true },
  );
  createEffect(
    () => ({
      known: numbers(),
      read: reading(),
      value: held(),
      from: country(),
      fixed: isFixed(),
    }),
    ({ known, read, value, from, fixed }) => {
      if (!known || !read || read.value === value) return;
      const last = before.last();
      if (last !== undefined && readPhone(known, last, from).value === value) {
        before.restore(input, last);
        setTyped(last);
      } else show(known, value, from, fixed);
    },
  );
  createEffect(message, (now = "") => {
    input.setCustomValidity(now);
    if (now === "") setIsLeft(false);
  });
  createEffect(
    createMemo(() => shownError() !== undefined),
    (isShown) => {
      if (isShown) announceFieldError(input);
    },
  );
  createEffect(problem, (now) => merged.onProblemChange?.(now), { defer: true });
  onSettled(() => {
    if (input.value !== text()) {
      setTyped(input.value);
      setIsUnread(true);
    }
    if (input.value !== "" || input.matches(":focus")) loadSoon();
    setIsInBrowser(true);
    return () => {
      isGone = true;
    };
  });
  createResetEffect(
    () => input,
    () => {
      setIsUnread(false);
      setIsLeft(false);
      const value = given();
      change(value, "reset");
      setKeptValue(undefined);
      setKeptCountry(undefined);
      flush();
      const known = numbers();
      if (known) show(known, value, country(), isFixed());
      else place(value);
    },
  );

  const leave = (event: Event) => {
    const known = numbers();
    if (known && !isUnread()) {
      place(tidyPhone(known, input.value, country()));
      report(readHeld(known, input.value, held(), country()), "input-commit", event);
      flush();
    }
    setIsLeft(message() !== undefined);
    flush();
  };

  const pick = (next: string, details: ChangeDetails) => {
    const known = numbers()!;
    merged.onCountryChange?.(next, details);
    if (details.canceled) return;
    isPicked = true;
    before.forget();
    setKeptCountry(next);
    place(movePhone(known, input.value, next));
    change(readPhone(known, input.value, next).value, details.reason, details.event);
    flush();
  };

  const code = () => {
    const known = numbers();
    const calling = known && callingCode(known, country());
    return calling ? `+${calling}` : (country() ?? "+");
  };
  const label = () => merged.countryLabel ?? t("phoneField.country");
  const named = () => {
    const chosen = country();
    if (chosen === null) return t("phoneField.none", { label: label() });
    return t("phoneField.named", {
      label: label(),
      country: isInBrowser() ? countryName(chosen, locale()) : chosen,
      code: code(),
    });
  };

  return (
    <Field
      class={merged.class}
      control={rest}
      label={merged.label}
      description={merged.description}
      error={merged.error ?? shownError()}
      required={merged.required}
      disabled={merged.disabled}
      invalid={merged.invalid || shownError() !== undefined}
    >
      {(control) => (
        <div
          ref={group}
          class="culmen-input-group culmen-phone-field"
          data-size={merged.size}
          onFocusIn={loadSoon}
          onFocusOut={(event) => {
            const next = (event.relatedTarget as Node | null) ?? document.activeElement;
            if (!group.contains(next) && !list.open()) leave(event);
          }}
        >
          <button
            ref={button}
            class="culmen-phone-field__country"
            type="button"
            disabled={merged.disabled || Boolean(merged.readonly)}
            aria-haspopup="listbox"
            aria-expanded={list.trigger["aria-expanded"]}
            aria-label={named()}
            onPointerEnter={list.trigger.onPointerEnter}
            onFocusIn={list.trigger.onFocusIn}
            onFocusOut={list.trigger.onFocusOut}
            onClick={(event) => {
              isPicked = false;
              list.trigger.onClick(event);
            }}
            onKeyDown={(event) => {
              isPicked = false;
              list.trigger.onKeyDown(event);
            }}
          >
            <span class="culmen-phone-field__code" dir="ltr">
              {code()}
            </span>
          </button>
          <input
            autocomplete="tel"
            inputmode="tel"
            {...rest}
            {...control}
            ref={[merged.ref, (element) => (input = element)]}
            class="culmen-input-group__input"
            type="tel"
            dir="ltr"
            defaultValue={given()}
            onBeforeInput={(event) => {
              if (isWritingText()) return;
              before.remember(input);
              callHandler(merged.onBeforeInput, event);
            }}
            onInput={(event) => {
              if (isWritingText()) return;
              const known = numbers();
              if (known) readNow(known, event);
              else {
                setTyped(input.value);
                setIsUnread(input.value !== "");
                loadSoon();
              }
              callHandler(merged.onInput, event);
            }}
            onCompositionStart={(event) => {
              composition.start();
              callHandler(merged.onCompositionStart, event);
            }}
            onCompositionEnd={(event) => {
              composition.end();
              const known = numbers();
              if (known) readNow(known, event);
              callHandler(merged.onCompositionEnd, event);
            }}
            onKeyDown={(event) => {
              callHandler(merged.onKeyDown, event);
              if (event.key === "Enter" && !event.isComposing && event.keyCode !== 229)
                leave(event);
            }}
            onInvalid={(event) => {
              loadSoon();
              leave(event);
              callHandler(merged.onInvalid, event);
            }}
          />
          <Show when={merged.name}>
            {(name) => (
              <input
                type="hidden"
                name={name()}
                form={merged.form}
                value={reading()?.value ?? (isUnread() ? "" : held())}
                disabled={merged.disabled}
              />
            )}
          </Show>
          <Show when={list.loaded()} keyed>
            {({ CountryList, known }) => (
              <CountryList
                anchor={button}
                label={label()}
                numbers={known}
                countries={merged.countries}
                chosen={country()}
                open={list.open() !== null}
                onClose={list.close}
                onPick={pick}
                finalFocus={() => (isPicked ? input : button)}
              />
            )}
          </Show>
        </div>
      )}
    </Field>
  );
}
