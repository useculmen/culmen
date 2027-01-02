import { merge, omit, type ComponentProps } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
  type PasswordInputOptions,
} from "@ui-sdk/solid/password-input";
import { passwordFieldMessages, type ChangeDetails, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/password-field";
import { attributed } from "../change.ts";
import { Field } from "../field/field.tsx";
import { hiddenIcon, visibleIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";

type PasswordFieldSpecProps = SpecProps<typeof spec>;

export type PasswordFieldSize = NonNullable<PasswordFieldSpecProps["size"]>;

export interface PasswordFieldProps
  extends
    PasswordFieldSpecProps,
    Omit<
      ComponentProps<typeof PasswordInputControl>,
      keyof PasswordFieldSpecProps | "class" | "render" | "autoComplete" | "readOnly"
    > {
  class?: string;
  label: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  name?: string;
  form?: string;
  autocomplete?: NonNullable<PasswordInputOptions["autoComplete"]>;
  readonly?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, details: ChangeDetails) => void;
  visible?: boolean;
  defaultVisible?: boolean;
  onVisibleChange?: (visible: boolean, details: ChangeDetails) => void;
  toggleLabel?: string;
}

export function PasswordField(props: PasswordFieldProps) {
  const { t } = useMessages(passwordFieldMessages);
  const merged = merge(
    {
      size: "md",
      required: false,
      disabled: false,
      invalid: false,
      autocomplete: "current-password",
    } as const,
    props,
  );
  const rest = omit(
    merged,
    "size",
    "required",
    "disabled",
    "invalid",
    "label",
    "description",
    "error",
    "class",
    "name",
    "form",
    "autocomplete",
    "readonly",
    "value",
    "defaultValue",
    "onValueChange",
    "visible",
    "defaultVisible",
    "onVisibleChange",
    "toggleLabel",
  );
  const options = () =>
    Object.fromEntries(
      Object.entries({
        name: merged.name,
        form: merged.form,
        readOnly: merged.readonly,
        value: merged.value,
        defaultValue: merged.defaultValue,
        visible: merged.visible,
        defaultVisible: merged.defaultVisible,
      }).filter(([, value]) => value !== undefined),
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
        <PasswordInput
          {...options()}
          class="culmen-password-field"
          data-size={merged.size}
          autoComplete={merged.autocomplete}
          required={merged.required}
          disabled={merged.disabled}
          onValueChange={attributed(merged.onValueChange)}
          onVisibleChange={attributed(merged.onVisibleChange)}
        >
          <PasswordInputControl
            {...rest}
            id={control.id}
            aria-labelledby={control["aria-labelledby"]}
            aria-describedby={control["aria-describedby"]}
            aria-invalid={control["aria-invalid"]}
            class="culmen-password-field__input"
          />
          <PasswordInputToggle
            class="culmen-password-field__toggle"
            aria-label={merged.toggleLabel ?? t("passwordField.show")}
          >
            <Icon
              icon={visibleIcon}
              class="culmen-password-field__icon"
              data-icon="visible"
              decorative
            />
            <Icon
              icon={hiddenIcon}
              class="culmen-password-field__icon"
              data-icon="hidden"
              decorative
            />
          </PasswordInputToggle>
        </PasswordInput>
      )}
    </Field>
  );
}
