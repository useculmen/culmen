import "@culmen/css/agent-status.css";
import { describeAgentStatus } from "@culmen/conformance/agent-status";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterEach, expect, test } from "vitest";
import { LocaleProvider } from "../locale/locale.tsx";
import { AgentStatus } from "./agent-status.tsx";

describeAgentStatus((props, container) => {
  const dispose = render(() => <AgentStatus {...props} />, container);
  flush();
  return dispose;
});

let dispose = () => {};

afterEach(() => dispose());

test("names the state itself when no label is given, in the provider's words", () => {
  dispose = render(
    () => (
      <>
        <AgentStatus status="waiting" />
        <LocaleProvider locale="fr" messages={{ "agentStatus.done": "Terminé" }}>
          <AgentStatus status="done" />
        </LocaleProvider>
      </>
    ),
    document.body,
  );
  flush();
  expect(
    [...document.querySelectorAll(".culmen-agent-status")].map((status) => status.textContent),
  ).toEqual(["Waiting for you", "Terminé"]);
});
