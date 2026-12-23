import { createMemo, createUniqueId, For, merge, omit, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { errorSummaryMessages, keepEqualItems, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/error-summary";
import { useMessages } from "../locale/locale.tsx";

type ErrorSummarySpecProps = SpecProps<typeof spec>;

export interface ErrorSummaryError {
  message: string;
  field?: string;
}

export interface ErrorSummaryProps
  extends
    ErrorSummarySpecProps,
    Omit<JSX.HTMLAttributes<HTMLDivElement>, keyof ErrorSummarySpecProps | "children" | "title"> {
  title?: string;
  errors: readonly ErrorSummaryError[];
  autoFocus?: boolean;
}

const focusable = 'input:not([type="hidden"]), select, textarea, button, [tabindex]';

const focusField = (link: HTMLElement, field: string) => {
  const target =
    document.getElementById(field) ??
    (link.closest("form") ?? document).querySelector<HTMLElement>(`[name="${CSS.escape(field)}"]`);
  const control = target?.matches(focusable)
    ? target
    : (target?.querySelector<HTMLElement>(focusable) ??
      target?.parentElement?.querySelector<HTMLElement>(focusable));
  control?.focus();
  return control != null;
};

export function ErrorSummary(props: ErrorSummaryProps) {
  const { t } = useMessages(errorSummaryMessages);
  const merged = merge({ autoFocus: true } as const, props);
  const rest = omit(merged, "title", "errors", "autoFocus", "class");
  const errors = createMemo<readonly ErrorSummaryError[]>((last) =>
    keepEqualItems(last, merged.errors),
  );
  const titleId = createUniqueId();
  let root: HTMLDivElement | undefined;
  onSettled(() => {
    if (merged.autoFocus) root?.focus();
  });
  return (
    <div
      {...rest}
      ref={root}
      class={["culmen-error-summary", merged.class]}
      role="alert"
      tabindex="-1"
      aria-labelledby={titleId}
    >
      <h2 class="culmen-error-summary__title" id={titleId}>
        {merged.title ?? t("errorSummary.title")}
      </h2>
      <ul class="culmen-error-summary__list">
        <For each={errors()}>
          {(error) => (
            <li class="culmen-error-summary__item">
              <Show when={error.field} fallback={error.message}>
                {(field) => (
                  <a
                    class="culmen-error-summary__link"
                    href={`#${field()}`}
                    onClick={(event) => {
                      if (focusField(event.currentTarget, field())) event.preventDefault();
                    }}
                  >
                    {error.message}
                  </a>
                )}
              </Show>
            </li>
          )}
        </For>
      </ul>
    </div>
  );
}
