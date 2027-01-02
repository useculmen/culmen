import { createEffect, createSignal, omit, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { fileTypeIcon } from "@culmen/icons";
import { Icon } from "../icon/icon.tsx";

export interface FilePreviewProps extends Omit<
  JSX.HTMLAttributes<HTMLSpanElement>,
  "children" | "aria-hidden"
> {
  fileName: string;
  src?: string | Blob | undefined;
}

interface PictureProps {
  src: string;
  onFail: () => void;
}

function Picture(props: PictureProps) {
  let image!: HTMLImageElement;
  onSettled(() => {
    if (image.complete && image.naturalWidth === 0) props.onFail();
  });
  return (
    <img
      ref={image}
      class="culmen-file-preview__image"
      src={props.src}
      alt=""
      onError={() => props.onFail()}
    />
  );
}

export function FilePreview(props: FilePreviewProps) {
  const rest = omit(props, "fileName", "src", "class");
  const [read, setRead] = createSignal<string>();
  const [failed, setFailed] = createSignal<string>();
  const address = () => (typeof props.src === "string" ? props.src : read());
  const shown = () => {
    const src = address();
    return src === failed() ? undefined : src;
  };
  createEffect(
    () => props.src,
    (src) => {
      if (!(src instanceof Blob) || !src.type.startsWith("image/")) return;
      const url = URL.createObjectURL(src);
      setRead(url);
      return () => {
        URL.revokeObjectURL(url);
        setRead();
      };
    },
  );
  return (
    <span {...rest} class={["culmen-file-preview", props.class]} aria-hidden="true">
      <Show
        when={shown()}
        keyed
        fallback={<Icon icon={fileTypeIcon(props.fileName)} size="lg" decorative />}
      >
        {(src) => <Picture src={src} onFail={() => setFailed(src)} />}
      </Show>
    </span>
  );
}
