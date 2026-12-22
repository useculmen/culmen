import {
  For,
  Show,
  createContext,
  createSignal,
  merge,
  omit,
  onSettled,
  useContext,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/file-icon";
import { fileTypeIcon } from "@culmen/icons";
import type { fileTypeDrawings } from "@culmen/icons/files";

type FileIconSpecProps = SpecProps<typeof spec>;

export type FileIconSize = NonNullable<FileIconSpecProps["size"]>;

interface FileIconBaseProps
  extends
    FileIconSpecProps,
    Omit<
      JSX.SvgSVGAttributes<SVGSVGElement>,
      keyof FileIconSpecProps | "children" | "role" | "aria-label" | "aria-hidden"
    > {
  name: string;
}

export type FileIconProps = FileIconBaseProps &
  ({ label: string; decorative?: never } | { decorative: true; label?: never });

export interface FileIconProviderProps {
  sprite: string;
  children: JSX.Element;
}

const Sprite = createContext<{ sprite: () => string } | null>(null);

export function FileIconProvider(props: FileIconProviderProps) {
  return <Sprite value={{ sprite: () => props.sprite }}>{props.children}</Sprite>;
}

export function FileIcon(props: FileIconProps) {
  const merged = merge({ size: "md" } as const, props);
  const rest = omit(merged, "size", "name", "label", "decorative", "class");
  const sprite = useContext(Sprite);
  const [drawings, setDrawings] = createSignal<typeof fileTypeDrawings>();
  onSettled(() => {
    if (!sprite)
      void import("@culmen/icons/files").then(
        (files) => setDrawings(files.fileTypeDrawings),
        () => {},
      );
  });
  const type = () => fileTypeIcon(merged.name);
  const drawing = () => drawings()?.[type()];
  return (
    <svg
      viewBox={drawing()?.viewBox}
      fill={drawing()?.fill}
      {...rest}
      class={["culmen-file-icon", merged.class]}
      data-size={merged.size}
      role={merged.label === undefined ? undefined : "img"}
      aria-label={merged.label}
      aria-hidden={merged.label === undefined ? "true" : undefined}
    >
      <Show
        when={sprite}
        fallback={<For each={drawing()?.paths}>{(path) => <path {...path} />}</For>}
      >
        {(served) => <use href={`${served().sprite()}#${type()}`} />}
      </Show>
    </svg>
  );
}
