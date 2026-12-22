import { DEV, createContext, merge, omit, useContext } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { SpecProps } from "@culmen/core";
import type spec from "@culmen/core/specs/file-icon";
import { fileTypeIcon } from "@culmen/icons";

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

let warnedMissingSprite = false;

export function FileIcon(props: FileIconProps) {
  const merged = merge({ size: "md" } as const, props);
  const rest = omit(merged, "size", "name", "label", "decorative", "class");
  const sprite = useContext(Sprite);
  if (DEV && !warnedMissingSprite && !sprite) {
    warnedMissingSprite = true;
    console.warn(
      "Culmen FileIcon has no FileIconProvider, so it draws nothing. Wrap the app in FileIconProvider with the URL of @culmen/icons/files.svg.",
    );
  }
  return (
    <svg
      {...rest}
      class={["culmen-file-icon", merged.class]}
      data-size={merged.size}
      role={merged.label === undefined ? undefined : "img"}
      aria-label={merged.label}
      aria-hidden={merged.label === undefined ? "true" : undefined}
    >
      <use href={`${sprite?.sprite() ?? ""}#${fileTypeIcon(merged.name)}`} />
    </svg>
  );
}
