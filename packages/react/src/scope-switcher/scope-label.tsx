"use client";

import { initials, type Scope } from "@culmen/core";
import { Avatar } from "../avatar/index.ts";

export function ScopeLabel({ label, image, description }: Scope) {
  return (
    <>
      <Avatar.Root className="culmen-scope-switcher__logo" size="sm" aria-hidden="true">
        {image && <Avatar.Image src={image} alt="" />}
        <Avatar.Fallback>{initials(label)}</Avatar.Fallback>
      </Avatar.Root>
      <span className="culmen-scope-switcher__text">
        <span className="culmen-scope-switcher__name">{label}</span>
        {description && <span className="culmen-scope-switcher__description">{description}</span>}
      </span>
    </>
  );
}
