import { Show } from "solid-js";
import { initials, type Scope } from "@culmen/core";
import { Avatar } from "../avatar/avatar.tsx";

export function ScopeLabel(props: { scope: Scope }) {
  return (
    <>
      <Avatar.Root class="culmen-scope-switcher__logo" size="sm" aria-hidden="true">
        <Show when={props.scope.image}>{(image) => <Avatar.Image src={image()} alt="" />}</Show>
        <Avatar.Fallback>{initials(props.scope.label)}</Avatar.Fallback>
      </Avatar.Root>
      <span class="culmen-scope-switcher__text">
        <span class="culmen-scope-switcher__name">{props.scope.label}</span>
        <Show when={props.scope.description}>
          <span class="culmen-scope-switcher__description">{props.scope.description}</span>
        </Show>
      </span>
    </>
  );
}
