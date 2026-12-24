import "@culmen/css/drawer.css";
import "@culmen/css/sidebar.css";
import { StrictMode } from "react";
import { expect, onTestFinished, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { Sidebar } from "./index.ts";

const loading = vi.hoisted(() => Promise.withResolvers<void>());

vi.mock(import("./narrow-drawer.tsx"), async (load) => {
  await loading.promise;
  return load();
});

const shown = () => document.querySelector(".culmen-sidebar");

test("a drawer that is still loading opens only for a person who waits for it", async () => {
  const container = document.body.appendChild(document.createElement("div"));
  container.style.inlineSize = "30rem";
  const dispose = mount(
    <StrictMode>
      <Sidebar.Provider>
        <Sidebar.Root>
          <Sidebar.MenuLink href="#inbox">Inbox</Sidebar.MenuLink>
        </Sidebar.Root>
        <Sidebar.Trigger />
        <button type="button">Next</button>
      </Sidebar.Provider>
    </StrictMode>,
    container,
  );
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  await expect.poll(shown).toBeNull();
  const [trigger, next] = container.querySelectorAll("button");
  const expanded = () => trigger!.getAttribute("aria-expanded");
  trigger!.focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(expanded).toBe("true");
  await userEvent.keyboard("{Escape}");
  await expect.poll(expanded).toBe("false");
  await userEvent.keyboard("{Enter}");
  await expect.poll(expanded).toBe("true");
  await userEvent.keyboard("{Tab}");
  expect(document.activeElement).toBe(next);
  await expect.poll(expanded).toBe("false");
  trigger!.focus();
  await userEvent.keyboard("{Enter}");
  expect(shown()).toBeNull();
  loading.resolve();
  await expect.poll(shown).not.toBeNull();
  await expect.poll(() => shown()!.contains(document.activeElement)).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(shown).toBeNull();
  await expect.poll(() => document.activeElement).toBe(trigger);
});
