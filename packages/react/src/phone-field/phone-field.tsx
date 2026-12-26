"use client";

import { phoneFieldMessages, type ChangeDetails } from "@culmen/core";
import {
  announceFieldError,
  canFormatTyped,
  changeFrom,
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
  type PhoneProblem,
  type PhoneReading,
} from "@culmen/core/phone";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type SyntheticEvent,
} from "react";
import { Field } from "../field/field.tsx";
import { useFormReset } from "../form-reset.ts";
import { useHydrated } from "../hydrated.ts";
import { useLazyMenu } from "../lazy-menu.ts";
import { useMessages } from "../locale/locale.tsx";
import { present } from "../present.ts";
import { mergeRefs } from "../refs.ts";
import { rememberText } from "../text-change.ts";
import { useKeptCallback } from "../use-kept.ts";
import type { PhoneFieldProps } from "./types.ts";

const loadList = async (numbers: Promise<PhoneNumbers>) => {
  const [{ Countries: CountryList }, known] = await Promise.all([
    import("./country-list.tsx"),
    numbers,
  ]);
  return { CountryList, known };
};

export function PhoneField({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  numbers: loader,
  name,
  form,
  value: given,
  defaultValue = "",
  onValueChange,
  country: givenCountry,
  defaultCountry = null,
  onCountryChange,
  countries,
  onProblemChange,
  countryLabel,
  readOnly = false,
  autoComplete = "tel",
  inputMode = "tel",
  onBeforeInput,
  onInput,
  onChange,
  onCompositionStart,
  onCompositionEnd,
  onKeyDown,
  onInvalid,
  ref,
  ...rest
}: PhoneFieldProps) {
  const { t, locale } = useMessages(phoneFieldMessages);
  const isHydrated = useHydrated();
  const [numbers, setNumbers] = useState<PhoneNumbers>();
  const [keptValue, setKeptValue] = useState(defaultValue);
  const [keptCountry, setKeptCountry] = useState(defaultCountry);
  const [typed, setTyped] = useState<string>();
  const [isUnread, setIsUnread] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const [isLeft, setIsLeft] = useState(false);
  const [initial] = useState(given ?? defaultValue);
  const [before] = useState(createTextRestore);
  const [composition] = useState(createComposition);
  const group = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const loading = useRef<Promise<PhoneNumbers>>(undefined);
  const isPicked = useRef(false);
  const told = useRef<PhoneProblem | null>(null);

  const held = given ?? keptValue;
  const written = useRef(held);
  const [lastHeld, setLastHeld] = useState(held);
  if (held !== lastHeld) {
    setLastHeld(held);
    if (!numbers) {
      setIsUnread(false);
      setTyped(undefined);
    }
  }
  const country = givenCountry === undefined ? keptCountry : givenCountry;
  const text = typed ?? held;
  const reading = numbers && !isUnread ? readHeld(numbers, text, held, country) : undefined;
  const readValue = reading?.value;
  if (numbers && givenCountry === undefined && reading && reading.value !== held) {
    const { country: found } = showPhone(numbers, held, country);
    if (found !== country) setKeptCountry(found);
  }
  const problem = reading?.problem ?? null;
  const message = isUnread
    ? t("phoneField.unchecked")
    : reading && phoneProblemText(reading, t, locale);
  if (isLeft && message === undefined) setIsLeft(false);
  const shownError = isLeft && (!isUnread || hasFailed) ? message : undefined;
  const isShown = shownError !== undefined;

  const attach = useMemo(() => mergeRefs<HTMLInputElement>(input, ref), [ref]);

  const place = (next: string) => {
    const field = input.current!;
    if (field.value !== next) field.value = next;
    setTyped(next);
  };

  const show = (known: PhoneNumbers, value: string, from: string | null) => {
    before.forget();
    if (givenCountry !== undefined) {
      place(phoneTextIn(known, value, from));
      return;
    }
    const shown = showPhone(known, value, from);
    setKeptCountry(shown.country);
    place(shown.text);
  };

  const change = (value: string, reason: string, event?: Event) => {
    if (value === held) return true;
    const details = changeFrom(reason, event);
    onValueChange?.(value, details);
    if (!details.canceled) setKeptValue(value);
    return !details.canceled;
  };

  const reportCountry = (read: PhoneReading, reason: string, event: Event) => {
    if (read.country !== null && read.country !== country) {
      const details = changeFrom(reason, event);
      onCountryChange?.(read.country, details);
      if (!details.canceled) setKeptCountry(read.country);
    }
  };

  const readNow = (known: PhoneNumbers, event: Event) => {
    const field = input.current!;
    const read = readPhone(known, field.value, country);
    reportCountry(read, "input-change", event);
    if (change(read.value, "input-change", event) && canFormatTyped(field, event))
      writeTyped(field, read.text);
    setTyped(field.value);
  };

  const arrive = useEffectEvent((known: PhoneNumbers) => {
    const field = input.current;
    if (!field) return;
    setIsUnread(false);
    if (isUnread) readNow(known, new Event("input"));
    else if (!field.matches(":focus") || field.selectionStart === field.value.length)
      show(known, held, country);
    else if (givenCountry === undefined) setKeptCountry(showPhone(known, held, country).country);
  });
  const load = () => {
    if (loading.current) return loading.current;
    const started = loader().then(
      async (known) => {
        await composition.ended();
        setNumbers(known);
        setHasFailed(false);
        arrive(known);
        return known;
      },
      (reason: unknown) => {
        loading.current = undefined;
        setHasFailed(true);
        throw reason;
      },
    );
    loading.current = started;
    return started;
  };
  const loadSoon = () => void load().catch(() => {});
  const start = useEffectEvent((field: HTMLInputElement) => {
    if (field.value !== initial) {
      setTyped(field.value);
      setIsUnread(true);
    }
    if (field.value !== "" || field.matches(":focus")) loadSoon();
  });
  const settle = useEffectEvent(
    (
      field: HTMLInputElement,
      known: PhoneNumbers | undefined,
      read: string | undefined,
      value: string,
      from: string | null,
    ) => {
      const isNew = written.current !== value;
      written.current = value;
      if (!known) {
        if (!isNew) return;
        field.value = value;
        if (value !== "") loadSoon();
        return;
      }
      if (read === undefined || read === value) return;
      const last = before.last();
      if (last !== undefined && readPhone(known, last, from).value === value)
        before.restore(field, last);
      else {
        before.forget();
        field.value = phoneTextIn(known, value, from);
      }
      setTyped(field.value);
    },
  );
  const tell = useEffectEvent((now: PhoneProblem | null) => onProblemChange?.(now));

  useEffect(() => rememberText(before)(input.current), [before]);
  useLayoutEffect(() => start(input.current!), []);
  useLayoutEffect(
    () => settle(input.current!, numbers, readValue, held, country),
    [numbers, readValue, held, country],
  );
  useLayoutEffect(() => input.current!.setCustomValidity(message ?? ""), [message]);
  useEffect(() => {
    if (isShown) announceFieldError(input.current!);
  }, [isShown]);
  useEffect(() => {
    if (told.current === problem) return;
    told.current = problem;
    tell(problem);
  }, [problem]);

  useFormReset(input, () => {
    const value = given ?? defaultValue;
    const from = givenCountry === undefined ? defaultCountry : givenCountry;
    setIsUnread(false);
    setIsLeft(false);
    change(value, "reset");
    setKeptValue(defaultValue);
    setKeptCountry(from);
    if (numbers) show(numbers, value, from);
    else place(value);
  });

  const list = useLazyMenu(button, () => loadList(load()));

  const leave = (event: SyntheticEvent) => {
    if (!numbers || isUnread) {
      setIsLeft(isUnread);
      return;
    }
    const tidy = tidyPhone(numbers, input.current!.value, country);
    const read = readHeld(numbers, tidy, held, country);
    place(tidy);
    reportCountry(read, "input-commit", event.nativeEvent);
    change(read.value, "input-commit", event.nativeEvent);
    setIsLeft(read.problem !== null);
  };

  const pick = (next: string, details: ChangeDetails) => {
    onCountryChange?.(next, details);
    if (!numbers || details.canceled) return;
    isPicked.current = true;
    before.forget();
    setKeptCountry(next);
    const moved = movePhone(numbers, input.current!.value, next);
    place(moved);
    change(readPhone(numbers, moved, next).value, details.reason, details.event);
  };

  const close = useKeptCallback(list.close);
  const keptPick = useKeptCallback(pick);
  const focusAfter = useKeptCallback(() => (isPicked.current ? input.current : button.current));

  const calling = numbers && callingCode(numbers, country);
  const groupLabel = countryLabel ?? t("phoneField.country");
  const code = calling ? `+${calling}` : (country ?? "+");

  return (
    <Field
      className={className}
      control={rest}
      label={label}
      description={description}
      error={present(error) ? error : shownError}
      required={required}
      disabled={disabled}
      invalid={invalid || isShown}
    >
      {(control) => (
        <div
          ref={group}
          className="culmen-input-group culmen-phone-field"
          data-size={size}
          onFocus={loadSoon}
          onBlur={(event) => {
            const next = event.relatedTarget ?? document.activeElement;
            if (!group.current?.contains(next) && !list.open) leave(event);
          }}
        >
          <button
            ref={button}
            className="culmen-phone-field__country"
            type="button"
            disabled={disabled || readOnly}
            aria-haspopup="listbox"
            aria-expanded={list.trigger["aria-expanded"]}
            aria-label={
              country === null
                ? t("phoneField.none", { label: groupLabel })
                : t("phoneField.named", {
                    label: groupLabel,
                    country: isHydrated ? countryName(country, locale) : country,
                    code,
                  })
            }
            onPointerEnter={list.trigger.onPointerEnter}
            onFocus={list.trigger.onFocus}
            onBlur={list.trigger.onBlur}
            onClick={(event) => {
              isPicked.current = false;
              list.trigger.onClick(event);
            }}
            onKeyDown={(event) => {
              isPicked.current = false;
              list.trigger.onKeyDown(event);
            }}
          >
            <span className="culmen-phone-field__code" dir="ltr">
              {code}
            </span>
          </button>
          <input
            {...rest}
            {...control}
            ref={attach}
            className="culmen-input-group__input"
            type="tel"
            dir="ltr"
            form={form}
            readOnly={readOnly}
            autoComplete={autoComplete}
            inputMode={inputMode}
            defaultValue={initial}
            onBeforeInput={(event) => {
              if (!isWritingText()) onBeforeInput?.(event);
            }}
            onInput={(event) => {
              if (isWritingText()) return;
              if (numbers) readNow(numbers, event.nativeEvent);
              else {
                setTyped(event.currentTarget.value);
                setIsUnread(event.currentTarget.value !== "");
                loadSoon();
              }
              onInput?.(event);
            }}
            onChange={(event) => {
              if (!isWritingText()) onChange?.(event);
            }}
            onCompositionStart={(event) => {
              composition.start();
              onCompositionStart?.(event);
            }}
            onCompositionEnd={(event) => {
              composition.end();
              if (numbers) readNow(numbers, event.nativeEvent);
              onCompositionEnd?.(event);
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              const { isComposing, keyCode } = event.nativeEvent;
              if (event.key === "Enter" && !isComposing && keyCode !== 229) leave(event);
            }}
            onInvalid={(event) => {
              loadSoon();
              leave(event);
              onInvalid?.(event);
            }}
          />
          {name && (
            <input
              type="hidden"
              name={name}
              form={form}
              value={readValue ?? (isUnread ? "" : held)}
              disabled={disabled}
            />
          )}
          {list.loaded && (
            <list.loaded.CountryList
              anchor={list.loaded.anchor}
              label={groupLabel}
              numbers={list.loaded.known}
              countries={countries}
              chosen={country}
              open={list.open !== null}
              onClose={close}
              onPick={keptPick}
              finalFocus={focusAfter}
            />
          )}
        </div>
      )}
    </Field>
  );
}
