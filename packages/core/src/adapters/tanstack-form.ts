export interface TanStackFieldMeta {
  readonly errors: readonly unknown[];
  readonly isBlurred: boolean;
}

export interface TanStackField<TValue> {
  readonly name: string;
  readonly state: { readonly value: TValue; readonly meta: TanStackFieldMeta };
  readonly form: { readonly state: { readonly submissionAttempts: number } };
  handleChange(value: NoInfer<TValue>): void;
  handleBlur(): void;
}

export interface TanStackFormState {
  readonly submissionAttempts: number;
  readonly errors: readonly unknown[];
  readonly fieldMeta: Readonly<Record<string, Pick<TanStackFieldMeta, "errors"> | undefined>>;
}

export interface FieldOptions {
  showErrors?: "submit" | "blur";
}

export interface FieldProps<TValue> {
  name: string;
  value: TValue;
  invalid: boolean;
  error?: string;
  onValueChange: (value: TValue) => void;
  onBlur: () => void;
}

export interface CheckedProps {
  name: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  onBlur: () => void;
}

export interface FormError {
  message: string;
  field?: string;
}

export function errorMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (typeof error === "object" && error !== null && "message" in error)
    return String(error.message);
  return String(error);
}

const firstMessage = (errors: readonly unknown[]) => {
  const first = errors.find((error) => error !== undefined && error !== null && error !== false);
  return first === undefined ? undefined : errorMessage(first);
};

export function fieldProps<TValue>(
  field: TanStackField<TValue>,
  { showErrors = "submit" }: FieldOptions = {},
): FieldProps<TValue> {
  const shown =
    field.form.state.submissionAttempts > 0 ||
    (showErrors === "blur" && field.state.meta.isBlurred);
  const error = shown ? firstMessage(field.state.meta.errors) : undefined;
  return {
    name: field.name,
    value: field.state.value,
    invalid: error !== undefined,
    ...(error === undefined ? {} : { error }),
    onValueChange: (value) => field.handleChange(value),
    onBlur: () => field.handleBlur(),
  };
}

export function checkedProps(field: TanStackField<boolean>): CheckedProps {
  return {
    name: field.name,
    checked: field.state.value,
    onCheckedChange: (checked) => field.handleChange(checked),
    onBlur: () => field.handleBlur(),
  };
}

export function formErrors(state: TanStackFormState): FormError[] {
  if (state.submissionAttempts === 0) return [];
  return [
    ...Object.entries(state.fieldMeta).flatMap(([field, meta]) => {
      const message = meta === undefined ? undefined : firstMessage(meta.errors);
      return message === undefined ? [] : [{ field, message }];
    }),
    ...state.errors.flatMap((error) => {
      const message = firstMessage([error]);
      return message === undefined ? [] : [{ message }];
    }),
  ];
}
