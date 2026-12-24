import "@culmen/css/alert.css";
import { alertFixture, describeAlert } from "@culmen/conformance/alert";
import { describe, expect, test } from "vitest";
import { mount } from "../story-support/mount.tsx";
import { Alert } from "./index.ts";

describe("parts", () => {
  describeAlert(({ class: className, actions, onClose, ...props }, container) => {
    return mount(
      <Alert.Root {...props} className={className}>
        <Alert.Title>{alertFixture.title}</Alert.Title>
        <Alert.Description>{alertFixture.description}</Alert.Description>
        {actions && (
          <Alert.Actions>
            <button type="button">{actions}</button>
          </Alert.Actions>
        )}
        {onClose && <Alert.Close onClick={() => onClose()} />}
      </Alert.Root>,
      container,
    );
  });
});

describe("whole", () => {
  describeAlert(({ class: className, actions, onClose, ...props }, container) => {
    return mount(
      <Alert
        {...props}
        className={className}
        title={alertFixture.title}
        description={alertFixture.description}
        actions={actions && <button type="button">{actions}</button>}
        {...(onClose && { onClose })}
      />,
      container,
    );
  });
});

test("draws a whole alert from its props", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<Alert title="Saved" variant="success" />, container);
  expect(container.querySelector(".culmen-alert")!.getAttribute("data-variant")).toBe("success");
  expect(container.querySelector(".culmen-alert__title")!.textContent).toBe("Saved");
  expect(container.querySelector(".culmen-alert__description")).toBeNull();
  dispose();
  container.remove();
});

test("draws no part for content that shows nothing", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = mount(<Alert title="Seat" description={false} />, container);
  expect([...container.querySelectorAll("div")].map(({ className }) => className)).toEqual([
    "culmen-alert",
    "culmen-alert__title",
  ]);
  dispose();
  container.remove();
});
