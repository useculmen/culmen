import "@culmen/css/empty.css";
import "@culmen/css/scene.css";
import { describeEmpty, emptyFixture } from "@culmen/conformance/empty";
import { nothingYetScene } from "@culmen/icons/scenes";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { describe, expect, test } from "vitest";
import { Scene } from "../scene/scene.tsx";
import { Empty } from "./empty.tsx";

describe("parts", () => {
  describeEmpty((props, container) => {
    const dispose = render(
      () => (
        <Empty.Root {...props}>
          <Empty.Media>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
            >
              <path d={emptyFixture.icon} />
            </svg>
          </Empty.Media>
          <Empty.Title>{emptyFixture.title}</Empty.Title>
          <Empty.Description>{emptyFixture.description}</Empty.Description>
          <Empty.Actions>{emptyFixture.actions}</Empty.Actions>
        </Empty.Root>
      ),
      container,
    );
    flush();
    return dispose;
  });
});

describe("whole", () => {
  describeEmpty((props, container) => {
    const dispose = render(
      () => (
        <Empty
          {...props}
          media={
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              aria-hidden="true"
            >
              <path d={emptyFixture.icon} />
            </svg>
          }
          title={emptyFixture.title}
          description={emptyFixture.description}
          actions={emptyFixture.actions}
        />
      ),
      container,
    );
    flush();
    return dispose;
  });
});

test("renders the title at the level the outline needs", () => {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(() => <Empty.Title level={2}>Title</Empty.Title>, host);
  flush();
  expect(host.querySelector(".culmen-empty__title")?.tagName).toBe("H2");
  dispose();
  host.remove();
});

test("draws only the parts that its props give", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <Empty title="No projects yet" />, container);
  flush();
  expect([...container.querySelectorAll("[class]")].map(({ className }) => className)).toEqual([
    "culmen-empty",
    "culmen-empty__title",
  ]);
  dispose();
  container.remove();
});

test("shows a scene at its own size, without the tile", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => <Empty title="No projects yet" media={<Scene scene={nothingYetScene} />} />,
    container,
  );
  flush();
  const media = container.querySelector(".culmen-empty__media")!;
  const scene = media.querySelector(".culmen-scene")!.getBoundingClientRect();
  expect(getComputedStyle(media).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect([scene.width, scene.height]).toEqual([176, 132]);
  expect(media.getBoundingClientRect().height).toBe(scene.height);
  dispose();
  container.remove();
});

test("takes the heading level of its title", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <Empty title="Page not found" headingLevel={1} />, container);
  flush();
  expect(container.querySelector("h1")!.textContent).toBe("Page not found");
  dispose();
  container.remove();
});
