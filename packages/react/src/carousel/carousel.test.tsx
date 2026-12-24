import "@culmen/css/carousel.css";
import { carouselFixture, describeCarousel } from "@culmen/conformance/carousel";
import {
  act,
  Profiler,
  StrictMode,
  useState,
  type ProfilerOnRenderCallback,
  type ReactNode,
} from "react";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { mount } from "../story-support/mount.tsx";
import { Carousel, type CarouselRootProps } from "./index.ts";

const Gallery = ({
  onDraw = () => {},
  children,
  ...props
}: Omit<CarouselRootProps, "aria-label" | "children"> & {
  children?: ReactNode;
  onDraw?: ProfilerOnRenderCallback;
}) => (
  <Profiler id="gallery" onRender={onDraw}>
    <Carousel.Root {...props} aria-label="Featured">
      <Carousel.Viewport>
        <Carousel.Content>
          {carouselFixture.map((name) => (
            <Carousel.Item key={name}>{name}</Carousel.Item>
          ))}
        </Carousel.Content>
      </Carousel.Viewport>
      <Carousel.Previous />
      <Carousel.Next />
      <Carousel.Indicators aria-label="Choose a slide">
        {carouselFixture.map((name) => (
          <Carousel.Indicator key={name} aria-label={name} />
        ))}
      </Carousel.Indicators>
      {children}
    </Carousel.Root>
  </Profiler>
);

describeCarousel(({ class: className, ...props }, container) => {
  const disposers: (() => void)[] = [];
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  act(() => {
    disposers.push(mount(<Gallery {...props} className={className} />, container));
  });
  vi.unstubAllGlobals();
  return () => disposers.forEach((dispose) => dispose());
});

const disposers: (() => void)[] = [];

afterEach(() => {
  for (const dispose of disposers.splice(0)) dispose();
});

const show = (...given: Parameters<typeof mount>) => {
  disposers.push(mount(...given));
};
const selected = () =>
  document.querySelector(".culmen-carousel__indicator[data-selected]")?.getAttribute("aria-label");
const viewport = () => document.querySelector<HTMLElement>(".culmen-carousel__viewport")!;
const next = () => page.getByRole("button", { name: "Next slide" });
const frame = () => new Promise(requestAnimationFrame);
const settled = () => new Promise((resolve) => setTimeout(resolve, 400));

const pointer = (type: string, x: number) =>
  viewport().dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 1,
      isPrimary: true,
      pointerType: "mouse",
      buttons: type === "pointerup" ? 0 : 1,
      clientX: x,
      clientY: 20,
    }),
  );

test("follows a drag without a draw in React", async () => {
  const draw = vi.fn();
  show(<Gallery onDraw={draw} />, document.body);
  await expect.poll(selected).toBe("Mountains");
  await settled();
  pointer("pointerdown", 200);
  pointer("pointermove", 180);
  await frame();
  await frame();
  draw.mockClear();
  const start = viewport().scrollLeft;
  for (let step = 1; step <= 20; step++) {
    pointer("pointermove", 180 - step * 5);
    await frame();
  }
  expect(viewport().scrollLeft).toBeGreaterThan(start + 80);
  expect(draw).not.toHaveBeenCalled();
  pointer("pointerup", 80);
});

test("stays on the app's page until the app moves it", async () => {
  const change = vi.fn();
  const Kept = () => {
    const [current, setCurrent] = useState(1);
    return (
      <>
        <Gallery page={current} onPageChange={change} />
        <button onClick={() => setCurrent(3)}>Last</button>
      </>
    );
  };
  show(<Kept />, document.body);
  await expect.poll(selected).toBe("Mountains");
  await userEvent.click(next());
  expect(change).toHaveBeenCalled();
  await settled();
  expect(selected()).toBe("Mountains");
  expect(viewport().scrollLeft).toBe(0);
  await userEvent.click(page.getByRole("button", { name: "Last" }));
  await expect.poll(selected).toBe("Forest");
});

test("names the play button after what it does, in StrictMode", async () => {
  show(
    <StrictMode>
      <Gallery loop interval={60_000}>
        <Carousel.PlayToggle />
      </Gallery>
    </StrictMode>,
    document.body,
  );
  const toggle = document.querySelector<HTMLElement>(".culmen-carousel__play-toggle")!;
  const first = toggle.textContent;
  await userEvent.click(toggle);
  await expect.poll(() => toggle.textContent).not.toBe(first);
  expect([first, toggle.textContent].toSorted()).toEqual(["Pause", "Play"]);
  await userEvent.click(next());
  await expect.poll(selected).toBe("Coast");
});
