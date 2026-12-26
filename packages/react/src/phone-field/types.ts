import type { ChangeDetails, SpecProps } from "@culmen/core";
import type { PhoneNumbers, PhoneNumbersLoader, PhoneProblem } from "@culmen/core/phone";
import type spec from "@culmen/core/specs/phone-field";
import type { ComponentPropsWithRef } from "react";
import type { FieldText } from "../field/types.ts";

type PhoneFieldSpecProps = SpecProps<typeof spec>;

export type PhoneFieldSize = NonNullable<PhoneFieldSpecProps["size"]>;

export interface PhoneFieldProps
  extends
    PhoneFieldSpecProps,
    FieldText,
    Omit<
      ComponentPropsWithRef<"input">,
      | keyof PhoneFieldSpecProps
      | "className"
      | "value"
      | "defaultValue"
      | "children"
      | "type"
      | "name"
      | "dir"
    > {
  className?: string | undefined;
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

export interface CountryListProps {
  anchor: HTMLElement;
  label: string;
  numbers: PhoneNumbers;
  countries: readonly string[] | undefined;
  chosen: string | null;
  open: boolean;
  onClose: () => void;
  onPick: (country: string, details: ChangeDetails) => void;
  finalFocus: () => HTMLElement | null;
}
