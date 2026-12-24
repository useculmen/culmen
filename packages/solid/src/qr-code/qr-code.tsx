import { Show, createMemo, omit } from "solid-js";
import type { JSX } from "@solidjs/web";
import { qrCode } from "@culmen/core/qr-code";

export interface QrCodeProps extends Omit<
  JSX.SvgSVGAttributes<SVGSVGElement>,
  "children" | "role" | "aria-label" | "aria-hidden" | "viewBox"
> {
  value: string;
  label: string;
  logo?: string | undefined;
}

export function QrCode(props: QrCodeProps) {
  const rest = omit(props, "value", "label", "logo", "class", "style");
  const code = createMemo(() => qrCode(props.value, { logo: Boolean(props.logo) }));
  const style = () =>
    typeof props.style === "string"
      ? `--culmen-qr-code-modules: ${code().size}; ${props.style}`
      : { ...(props.style || undefined), "--culmen-qr-code-modules": code().size };
  return (
    <svg
      {...rest}
      class={["culmen-qr-code", props.class]}
      style={style()}
      viewBox={`0 0 ${code().size} ${code().size}`}
      role="img"
      aria-label={props.label}
    >
      <rect class="culmen-qr-code__background" width="100%" height="100%" fill="#ffffff" />
      <path class="culmen-qr-code__modules" d={code().path} fill="#000000" />
      <Show when={code().logo}>
        {(logo) => (
          <image
            class="culmen-qr-code__logo"
            href={props.logo}
            x={logo().offset}
            y={logo().offset}
            width={logo().size}
            height={logo().size}
          />
        )}
      </Show>
    </svg>
  );
}
