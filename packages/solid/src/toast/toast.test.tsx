import "@culmen/css/button.css";
import "@culmen/css/toast.css";
import { describeToast } from "@culmen/conformance/toast";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { Toaster, createToaster } from "./toast.tsx";

describeToast((props, container) => {
  const queue = createToaster();
  const dispose = render(
    () => (
      <Toaster
        toaster={queue}
        side={props.side ?? "bottom"}
        align={props.align ?? "end"}
        class={props.class ?? ""}
        expanded={props.expanded ?? false}
      />
    ),
    container,
  );
  flush();
  for (let index = 0; index < (props.count ?? 1); index++)
    queue({
      title: index === 0 ? props.title : `${props.title} ${index + 1}`,
      description: props.description,
      type: props.type ?? "default",
      duration: Infinity,
      ...(props.action && { action: props.action }),
    });
  return () => {
    queue.dismiss();
    dispose();
  };
});
