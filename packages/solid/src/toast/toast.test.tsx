import "@culmen/css/button.css";
import "@culmen/css/toast.css";
import { describeToast } from "@culmen/conformance/toast";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, test } from "vitest";
import { Toaster, createToaster, toast } from "./toast.tsx";

describeToast((props, container) => {
  const queue = createToaster(
    props.toastDuration === undefined ? {} : { duration: props.toastDuration },
  );
  const duration = props.toastDuration === undefined ? Infinity : props.duration;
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
      ...(duration !== undefined && { duration }),
      ...(props.action && { action: props.action }),
    });
  return () => {
    queue.dismiss();
    dispose();
  };
});

const durations = (queue: typeof toast) => queue.toasts().map((item) => item.duration);

describe("Toast durations", () => {
  const action = { label: "Undo" };

  test.each([
    ["the shared queue", () => toast],
    ["a queue of its own", () => createToaster()],
  ])("times out after 5 s on %s, except errors and actions", (_, create) => {
    const queue = create();
    queue("Saved");
    queue.error("Upload failed");
    queue("Archived", { action });
    expect(durations(queue)).toEqual([Infinity, Infinity, 5000]);
    queue.dismiss();
  });

  test("follows a toast as updates change its type or give it an action", () => {
    const queue = createToaster();
    const saving = queue.loading("Saving");
    expect(durations(queue)).toEqual([Infinity]);
    queue.update(saving, { type: "success" });
    expect(durations(queue)).toEqual([5000]);
    queue.update(saving, { action });
    expect(durations(queue)).toEqual([Infinity]);
    queue.update(saving, { type: "error" });
    expect(durations(queue)).toEqual([Infinity]);
  });

  test("keeps a duration the app gives, through later updates", () => {
    const queue = createToaster();
    const failed = queue.error("Upload failed", { duration: 8000 });
    queue.update(failed, { title: "Upload failed again" });
    expect(durations(queue)).toEqual([8000]);
  });
});
