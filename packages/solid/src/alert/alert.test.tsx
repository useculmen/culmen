import "@culmen/css/alert.css";
import { alertFixture, describeAlert } from "@culmen/conformance/alert";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, test } from "vitest";
import { Alert } from "./alert.tsx";

describe("parts", () => {
  describeAlert(({ actions, onClose, ...props }, container) => {
    const dispose = render(
      () => (
        <Alert.Root {...props}>
          <Alert.Title>{alertFixture.title}</Alert.Title>
          <Alert.Description>{alertFixture.description}</Alert.Description>
          {actions && (
            <Alert.Actions>
              <button type="button">{actions}</button>
            </Alert.Actions>
          )}
          {onClose && <Alert.Close onClick={() => onClose()} />}
        </Alert.Root>
      ),
      container,
    );
    flush();
    return dispose;
  });
});

describe("whole", () => {
  describeAlert(({ actions, onClose, ...props }, container) => {
    const dispose = render(
      () => (
        <Alert
          {...props}
          title={alertFixture.title}
          description={alertFixture.description}
          actions={actions && <button type="button">{actions}</button>}
          {...(onClose && { onClose })}
        />
      ),
      container,
    );
    flush();
    return dispose;
  });
});

test("draws a whole alert from its props", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <Alert title="Saved" variant="success" />, container);
  flush();
  expect(container.querySelector(".culmen-alert")!.getAttribute("data-variant")).toBe("success");
  expect(container.querySelector(".culmen-alert__title")!.textContent).toBe("Saved");
  expect(container.querySelector(".culmen-alert__description")).toBeNull();
  dispose();
  container.remove();
});

test("draws no part for content that shows nothing", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <Alert title="Seat" description={false} />, container);
  flush();
  expect([...container.querySelectorAll("div")].map(({ className }) => className)).toEqual([
    "culmen-alert",
    "culmen-alert__title",
  ]);
  dispose();
  container.remove();
});
