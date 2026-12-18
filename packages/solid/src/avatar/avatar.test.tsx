import "@culmen/css/avatar.css";
import { avatarFixture, describeAvatar } from "@culmen/conformance/avatar";
import { render } from "@solidjs/web";
import { flush, omit, Show } from "solid-js";
import { Avatar } from "./avatar.tsx";

describeAvatar((props, container) => {
  const rest = omit(props, "src");
  const dispose = render(
    () => (
      <Avatar.Root {...rest}>
        <Show when={props.src}>
          {(src) => <Avatar.Image src={src()} alt={avatarFixture.alt} />}
        </Show>
        <Avatar.Fallback>{avatarFixture.fallback}</Avatar.Fallback>
      </Avatar.Root>
    ),
    container,
  );
  flush();
  return dispose;
});
