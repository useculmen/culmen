import { createMemo, createSignal, For, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { responseCompareMessages, type ChangeDetails, type ComparedResponse } from "@culmen/core";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";

export interface ResponseCompareProps<
  Response extends ComparedResponse = ComparedResponse,
> extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "role" | "children"> {
  "aria-label": string;
  responses: readonly Response[];
  children: (response: () => Response) => JSX.Element;
  primary?: string | null | undefined;
  onPrimaryChange?: ((primary: string | null, details: ChangeDetails) => void) | undefined;
}

export function ResponseCompare<Response extends ComparedResponse>(
  props: ResponseCompareProps<Response>,
) {
  const { t } = useMessages(responseCompareMessages);
  const rest = omit(props, "responses", "children", "primary", "onPrimaryChange", "class");
  const [picked, setPicked] = createSignal<string>();
  const shown = createMemo(() => {
    const has = (id: string | null | undefined) =>
      props.responses.some((response) => response.id === id);
    return [picked(), props.primary].find(has) ?? props.responses[0]?.id;
  });
  return (
    <div {...rest} class={["culmen-response-compare", props.class]} role="group">
      <Show when={props.responses.length > 1}>
        <div
          class="culmen-response-compare__switch"
          role="group"
          aria-label={t("responseCompare.switch")}
        >
          <For each={props.responses} keyed={(response) => response.id}>
            {(response) => {
              const pressed = createMemo(() => shown() === response().id);
              return (
                <button
                  class="culmen-response-compare__choice"
                  type="button"
                  aria-pressed={pressed() ? "true" : "false"}
                  onClick={() => setPicked(response().id)}
                >
                  {response().label}
                </button>
              );
            }}
          </For>
        </div>
      </Show>
      <div class="culmen-response-compare__responses">
        <For each={props.responses} keyed={(response) => response.id}>
          {(response) => {
            const visible = createMemo(() => shown() === response().id);
            const primary = createMemo(() => props.primary === response().id);
            const action = () => t(primary() ? "responseCompare.used" : "responseCompare.use");
            return (
              <div
                class="culmen-response-compare__response"
                role="group"
                aria-label={response().label}
                data-shown={visible() ? "" : undefined}
                data-primary={primary() ? "" : undefined}
              >
                <div class="culmen-response-compare__header">
                  <span class="culmen-response-compare__name">{response().label}</span>
                  <Show when={response().description}>
                    <span class="culmen-response-compare__description">
                      {response().description}
                    </span>
                  </Show>
                  <Show when={props.onPrimaryChange}>
                    <Button
                      class="culmen-response-compare__use"
                      variant="ghost"
                      size="sm"
                      aria-pressed={primary() ? "true" : "false"}
                      aria-label={t("responseCompare.useNamed", {
                        action: action(),
                        name: response().label,
                      })}
                      onClick={(event) =>
                        props.onPrimaryChange?.(
                          primary() ? null : response().id,
                          changeFrom("item-press", event),
                        )
                      }
                    >
                      {action()}
                    </Button>
                  </Show>
                </div>
                <div class="culmen-response-compare__body">{props.children(response)}</div>
              </div>
            );
          }}
        </For>
      </div>
    </div>
  );
}
