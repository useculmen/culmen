import { createMemo, createSignal, omit, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { isSafeUrl, linkPreviewMessages, type ChangeDetails } from "@culmen/core";
import { closeIcon } from "@culmen/icons";
import { changeFrom } from "../change.ts";
import { IconButton } from "../icon-button/icon-button.tsx";
import { useMessages } from "../locale/locale.tsx";

export interface LinkPreviewProps extends Omit<
  JSX.HTMLAttributes<HTMLDivElement>,
  "children" | "title"
> {
  href: string;
  title: string;
  description?: string | undefined;
  site?: string | undefined;
  image?: string | undefined;
  target?: string | undefined;
  rel?: string | undefined;
  onRemove?: ((details: ChangeDetails<"remove-press">) => void) | undefined;
}

const hostOf = (href: string) =>
  URL.canParse(href) ? new URL(href).host.replace(/^www\./, "") : undefined;

function Picture(props: { src: string; onFail: () => void }) {
  let image!: HTMLImageElement;
  onSettled(() => {
    if (image.complete && image.naturalWidth === 0) props.onFail();
  });
  return (
    <img
      ref={image}
      class="culmen-link-preview__image"
      src={props.src}
      alt=""
      loading="lazy"
      referrerpolicy="no-referrer"
      onError={() => props.onFail()}
    />
  );
}

export function LinkPreview(props: LinkPreviewProps) {
  const { t } = useMessages(linkPreviewMessages);
  const rest = omit(
    props,
    "href",
    "title",
    "description",
    "site",
    "image",
    "target",
    "rel",
    "onRemove",
    "class",
  );
  const [failed, setFailed] = createSignal<string>();
  const linked = createMemo(() => isSafeUrl(props.href));
  const site = createMemo(() => props.site ?? hostOf(props.href));
  const image = () => (props.image && props.image !== failed() ? props.image : undefined);
  return (
    <div {...rest} class={["culmen-link-preview", props.class]}>
      <div class="culmen-link-preview__body">
        <Show when={site()}>
          <span class="culmen-link-preview__site">{site()}</span>
        </Show>
        <Show
          when={linked()}
          fallback={<span class="culmen-link-preview__title">{props.title}</span>}
        >
          <a
            class="culmen-link-preview__title"
            href={props.href}
            target={props.target}
            rel={props.rel}
          >
            {props.title}
          </a>
        </Show>
        <Show when={props.description}>
          <p class="culmen-link-preview__description">{props.description}</p>
        </Show>
      </div>
      <Show when={image()} keyed>
        {(src) => <Picture src={src} onFail={() => setFailed(src)} />}
      </Show>
      <Show when={props.onRemove}>
        <IconButton
          class="culmen-link-preview__remove"
          icon={closeIcon}
          size="sm"
          tooltip={false}
          aria-label={t("linkPreview.remove", { title: props.title })}
          onClick={(event) => props.onRemove?.(changeFrom("remove-press", event))}
        />
      </Show>
    </div>
  );
}
