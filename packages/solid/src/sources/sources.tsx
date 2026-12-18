import { For, merge, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { sourceLink, type Source, type SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/sources";

type SourcesSpecProps = SpecProps<typeof spec>;

export interface SourcesProps
  extends
    SourcesSpecProps,
    Omit<JSX.DetailsHtmlAttributes<HTMLDetailsElement>, keyof SourcesSpecProps | "children"> {
  sources: readonly Source[];
  summary?: string;
}

export function Sources(props: SourcesProps) {
  const merged = merge({ open: false } as const, props);
  const rest = omit(merged, "open", "sources", "summary", "class");
  return (
    <details {...rest} class={["culmen-sources", merged.class]} open={merged.open}>
      <summary class="culmen-sources__summary">
        {merged.summary ?? `Used ${merged.sources.length} sources`}
      </summary>
      <ol class="culmen-sources__list">
        <For each={merged.sources}>
          {(source) => {
            const link = () => sourceLink(source.url);
            return (
              <li class="culmen-sources__item" id={source.id}>
                <a class="culmen-sources__link" href={link().href ?? undefined} rel="noreferrer">
                  <span class="culmen-sources__title">{source.title}</span>
                  <span class="culmen-sources__host">{link().host}</span>
                </a>
              </li>
            );
          }}
        </For>
      </ol>
    </details>
  );
}
