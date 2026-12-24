import "@culmen/css/agent-status.css";
import { describeAgentStatus } from "@culmen/conformance/agent-status";
import { expect, test } from "vitest";
import { LocaleProvider } from "../locale/index.ts";
import { mount } from "../story-support/mount.tsx";
import { AgentStatus } from "./agent-status.tsx";

describeAgentStatus(({ class: className, ...props }, container) =>
  mount(<AgentStatus {...props} className={className} />, container),
);

test("names the state itself when no label is given, in the provider's words", () => {
  const dispose = mount(
    <>
      <AgentStatus status="waiting" />
      <LocaleProvider locale="fr" messages={{ "agentStatus.done": "Terminé" }}>
        <AgentStatus status="done" />
      </LocaleProvider>
    </>,
    document.body,
  );
  expect(
    [...document.querySelectorAll(".culmen-agent-status")].map((status) => status.textContent),
  ).toEqual(["Waiting for you", "Terminé"]);
  dispose();
});
