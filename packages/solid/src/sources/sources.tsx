import { For, merge, omit, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  sourceLink,
  sourceMatch,
  sourcesMessages,
  type Source,
  type SpecProps,
} from "@culmen/core";
import type spec from "@culmen/core/specs/sources";
import { createDisclosure, disclosureKeys, type DisclosureProps } from "../disclosure.ts";
import { useMessages } from "../locale/locale.tsx";

type SourcesSpecProps = SpecProps<typeof spec>;

export interface SourcesProps
  extends
    Omit<SourcesSpecProps, "open">,
    DisclosureProps,
    Omit<
      JSX.DetailsHtmlAttributes<HTMLDetailsElement>,
      keyof SourcesSpecProps | keyof DisclosureProps | "children"
    > {
  sources: readonly Source[];
  summary?: string;
}

export function Sources(props: SourcesProps) {
  const { t, locale } = useMessages(sourcesMessages);
  const merged = merge({} as const, props);
  const rest = omit(merged, "sources", "summary", "class", ...disclosureKeys);
  const disclosure = createDisclosure(merged, true);
  return (
    <details
      {...rest}
      class={["culmen-sources", merged.class]}
      open={disclosure.open()}
      onToggle={disclosure.onToggle}
    >
      <summary onClick={disclosure.onPress} class="culmen-sources__summary">
        {merged.summary ?? t("sources.summary", { count: merged.sources.length })}
      </summary>
      <ol class="culmen-sources__list">
        <For each={merged.sources} keyed={false}>
          {(source) => {
            const link = () => sourceLink(source().url);
            return (
              <li class="culmen-sources__item" id={source().id}>
                <a class="culmen-sources__link" href={link().href ?? undefined} rel="noreferrer">
                  <span class="culmen-sources__title">{source().title}</span>
                  <span class="culmen-sources__host">{link().host}</span>
                  <Show when={sourceMatch(source().score, locale())}>
                    {(percent) => (
                      <span class="culmen-sources__score">
                        {t("sources.match", { percent: percent() })}
                      </span>
                    )}
                  </Show>
                </a>
                <Show when={source().quote}>
                  {(quote) => <q class="culmen-sources__quote">{quote()}</q>}
                </Show>
              </li>
            );
          }}
        </For>
      </ol>
    </details>
  );
}
