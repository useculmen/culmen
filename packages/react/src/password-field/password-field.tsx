"use client";

import { attributeChange, passwordFieldMessages } from "@culmen/core";
import { hiddenIcon, visibleIcon } from "@culmen/icons";
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from "@ui-sdk/react/password-input";
import { defined } from "../defined.ts";
import { Field } from "../field/field.tsx";
import { Icon } from "../icon/icon.tsx";
import { useMessages } from "../locale/locale.tsx";
import type { PasswordFieldProps } from "./types.ts";

export function PasswordField({
  size = "md",
  required = false,
  disabled = false,
  invalid = false,
  label,
  description,
  error,
  className,
  name,
  form,
  autoComplete = "current-password",
  readOnly,
  value,
  defaultValue,
  onValueChange,
  visible,
  defaultVisible,
  onVisibleChange,
  toggleLabel,
  ...rest
}: PasswordFieldProps) {
  const { t } = useMessages(passwordFieldMessages);
  return (
    <Field
      className={className}
      control={rest}
      label={label}
      description={description}
      error={error}
      required={required}
      disabled={disabled}
      invalid={invalid}
    >
      {({ required: _required, disabled: _disabled, ...control }) => (
        <PasswordInput
          {...defined({ name, form, readOnly, value, defaultValue, visible, defaultVisible })}
          className="culmen-password-field"
          data-size={size}
          autoComplete={autoComplete}
          required={required}
          disabled={disabled}
          onValueChange={(next, details) => onValueChange?.(next, attributeChange(details))}
          onVisibleChange={(next, details) => onVisibleChange?.(next, attributeChange(details))}
        >
          <PasswordInputControl {...rest} {...control} className="culmen-password-field__input" />
          <PasswordInputToggle
            className="culmen-password-field__toggle"
            render={<button type="button" aria-controls={control.id} />}
            aria-label={toggleLabel ?? t("passwordField.show")}
          >
            <Icon
              icon={visibleIcon}
              className="culmen-password-field__icon"
              data-icon="visible"
              decorative
            />
            <Icon
              icon={hiddenIcon}
              className="culmen-password-field__icon"
              data-icon="hidden"
              decorative
            />
          </PasswordInputToggle>
        </PasswordInput>
      )}
    </Field>
  );
}
