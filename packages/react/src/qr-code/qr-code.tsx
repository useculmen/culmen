"use client";

import { qrCode } from "@culmen/core/qr-code";
import { useMemo, type CSSProperties } from "react";
import { classes } from "../classes.ts";
import type { QrCodeProps } from "./types.ts";

export function QrCode({ value, label, logo, className, style, ...rest }: QrCodeProps) {
  const hasLogo = Boolean(logo);
  const code = useMemo(() => qrCode(value, { logo: hasLogo }), [value, hasLogo]);
  return (
    <svg
      {...rest}
      className={classes("culmen-qr-code", className)}
      style={{ ...style, "--culmen-qr-code-modules": code.size } as CSSProperties}
      viewBox={`0 0 ${code.size} ${code.size}`}
      role="img"
      aria-label={label}
    >
      <rect className="culmen-qr-code__background" width="100%" height="100%" fill="#ffffff" />
      <path className="culmen-qr-code__modules" d={code.path} fill="#000000" />
      {code.logo && (
        <image
          className="culmen-qr-code__logo"
          href={logo}
          x={code.logo.offset}
          y={code.logo.offset}
          width={code.logo.size}
          height={code.logo.size}
        />
      )}
    </svg>
  );
}
