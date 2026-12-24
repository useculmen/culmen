import {
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  deep,
  For,
  merge,
  omit,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  flowWalkthroughMessages,
  keepEqual,
  type ChangeDetails,
  type SpecProps,
} from "@culmen/core";
import {
  arrangeSteps,
  readingTime,
  stagesOf,
  stageCards,
  stepLinks,
  uniqueSteps,
  zoomToFit,
  type Box,
  type FlowStep,
  type LinkPlace,
  type StageCard,
} from "@culmen/core/engines/walkthrough";
import type spec from "@culmen/core/specs/flow-walkthrough";
import { pauseIcon, playIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { callHandler, changeFrom } from "../change.ts";
import { createFocusReturn } from "../focus-return.ts";
import { ignoreHeldEnter } from "../held-enter.ts";
import { useMessages } from "../locale/locale.tsx";
import { createSpeaker } from "../speaker.ts";
import { Stepper } from "../stepper/stepper.tsx";

export type { FlowStep, FlowStepNext } from "@culmen/core/engines/walkthrough";

type FlowWalkthroughSpecProps = SpecProps<typeof spec>;

export type FlowWalkthroughShape = NonNullable<FlowWalkthroughSpecProps["shape"]>;

export type FlowWalkthroughChangeReason =
  | "step-press"
  | "next-press"
  | "previous-press"
  | "flow-press"
  | "play";

export interface FlowWalkthroughProps<T extends FlowStep = FlowStep>
  extends
    FlowWalkthroughSpecProps,
    Omit<JSX.HTMLAttributes<HTMLElement>, keyof FlowWalkthroughSpecProps | "children"> {
  "aria-label": string;
  steps: readonly T[];
  step?: string | null;
  defaultStep?: string | null;
  onStepChange?: (step: string | null, details: ChangeDetails<FlowWalkthroughChangeReason>) => void;
  children?: (step: T) => JSX.Element;
}

interface StepMove {
  to: string | null;
  trail: readonly string[];
  link?: string;
}

const screens = {
  portrait: { width: 320, height: 456 },
  landscape: { width: 640, height: 448 },
} as const;

const stageCard = { width: 320, height: 300 };
const narrow = 640;
const tooSmall = 0.3;
const travelTime = 1_200;
const answerTime = 5_000;

const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const placed = ({ x, y, width, height }: Box) => ({
  transform: `translate(${x}px,${y}px)`,
  width: `${width}px`,
  height: `${height}px`,
});

const travel = (element: HTMLElement, { points }: LinkPlace) => {
  const lengths = points.map((point, index) => {
    const before = points[index - 1] ?? point;
    return Math.hypot(point[0] - before[0], point[1] - before[1]);
  });
  const total = lengths.reduce((sum, length) => sum + length, 0) || 1;
  let done = 0;
  return element.animate(
    points.map(([x, y], index) => {
      done += lengths[index]!;
      return {
        transform: `translate(${x}px,${y}px) translate(-50%,-50%)`,
        opacity: 1,
        offset: Math.min(1, done / total),
      };
    }),
    { duration: travelTime, easing: "ease-in-out" },
  );
};

export function FlowWalkthrough<T extends FlowStep = FlowStep>(props: FlowWalkthroughProps<T>) {
  const { t, locale } = useMessages(flowWalkthroughMessages);
  const merged = merge({ shape: "portrait" } as const, props);
  const rest = omit(
    merged,
    "shape",
    "steps",
    "step",
    "defaultStep",
    "onStepChange",
    "children",
    "class",
    "ref",
    "onFocusIn",
    "onFocusOut",
  );
  const id = createUniqueId();
  let root!: HTMLElement;
  let view!: HTMLDivElement;
  let traveler!: HTMLSpanElement;
  let play!: HTMLButtonElement;

  const [room, setRoom] = createSignal({ width: 1200, height: 560 });
  const [ownStep, setOwnStep] = createSignal(untrack(() => props.defaultStep ?? null));
  const [trail, setTrail] = createSignal<readonly string[]>([]);
  const [playing, setPlaying] = createSignal(false);
  const [ownStage, setStage] = createSignal<string | null>(null);
  const [asked, setAsked] = createSignal<"stages" | "screens">();
  const [pointed, setPointed] = createSignal<string | null>(null);
  const [lit, setLit] = createSignal<string | null>(null);
  const [still, setStill] = createSignal(true);

  const steps = createMemo<readonly T[]>((before) =>
    keepEqual(before, uniqueSteps(deep(merged.steps))),
  );
  const byId = createMemo(() => new Map(steps().map((step) => [step.id, step])));
  const current = createMemo(() =>
    byId().get((merged.step === undefined ? ownStep() : merged.step) ?? ""),
  );
  const currentId = createMemo(() => current()?.id ?? null);
  const stages = createMemo(() => stagesOf(steps()));
  const stage = createMemo(() => stages().find((name) => name === ownStage()) ?? null);
  const isNarrow = createMemo(() => room().width < narrow);
  const options = () => ({ screen: screens[merged.shape], room: room(), down: isNarrow() });
  const whole = createMemo(() => arrangeSteps(steps(), options()));
  const overviewZoom = (flow: { width: number; height: number }) =>
    zoomToFit(flow, isNarrow() ? { ...room(), height: Infinity } : room());
  const isLong = createMemo(() => stages().length > 1 && overviewZoom(whole()) < tooSmall);
  const isOverview = createMemo(() => currentId() === null && stage() === null);
  const inStages = createMemo(() => isOverview() && isLong() && (asked() ?? "stages") === "stages");
  const cards = createMemo(
    () => new Map(inStages() ? stageCards(steps()).map((card) => [card.id, card]) : []),
  );
  const shown = createMemo<readonly FlowStep[]>(() =>
    inStages() ? [...cards().values()] : steps(),
  );
  const flow = createMemo(() =>
    inStages()
      ? arrangeSteps(shown(), { ...options(), screen: stageCard, leastZoom: 0.5 })
      : whole(),
  );
  const links = createMemo(() => Map.groupBy(stepLinks(shown()), ({ from }) => from));
  const next = createMemo(() => links().get(currentId() ?? "") ?? []);
  const places = createMemo(() => new Map(flow().steps.map((place) => [place.id, place])));

  const camera = createMemo(() => {
    const { width, height } = room();
    const step = places().get(currentId() ?? "");
    const near = step ?? flow().stages.find((place) => place.stage === stage());
    if (!near) {
      const zoom = overviewZoom(flow());
      return {
        zoom,
        x: (width - flow().width * zoom) / 2,
        y: Math.max(0, (height - flow().height * zoom) / 2),
      };
    }
    const above = step ? 36 : 0;
    const zoom = zoomToFit(near, { width: width - 32, height: height - 40 - 2 * above });
    return {
      zoom,
      x: width / 2 - (near.x + near.width / 2) * zoom,
      y: (height + above) / 2 - (near.y + near.height / 2) * zoom,
    };
  });

  onSettled(() => {
    let frame = 0;
    const sizes = new ResizeObserver(() => {
      setStill(true);
      setRoom({ width: view.clientWidth, height: view.clientHeight });
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => setStill(false));
      });
    });
    sizes.observe(view);
    return () => {
      sizes.disconnect();
      cancelAnimationFrame(frame);
    };
  });

  const focus = createFocusReturn(
    () => root,
    () => [currentId(), stage(), inStages()],
    () => play,
  );

  createEffect(isOverview, (isOpen) => {
    if (!isOpen) view.scrollTop = 0;
  });

  let move: StepMove | undefined;

  const go = (
    to: string | null,
    reason: FlowWalkthroughChangeReason,
    event?: Event,
    over?: Omit<StepMove, "to">,
  ) => {
    const details = changeFrom(reason, event);
    merged.onStepChange?.(to, details);
    if (details.canceled) return false;
    move = { to, trail: [], ...over };
    setOwnStep(to);
    return true;
  };

  createEffect(currentId, (now, before) => {
    if (before === undefined) return;
    const made = move?.to === now ? move : undefined;
    move = undefined;
    setTrail(made?.trail ?? []);
    setLit(made?.link ?? null);
    setPointed(null);
    setStage(null);
    if (now === null) setPlaying(false);
  });

  const follow = (link: { id: string; to: string }, reason: "next-press" | "play", event?: Event) =>
    go(link.to, reason, event, { trail: [...trail(), currentId()!], link: link.id });

  createEffect(lit, (link) => {
    const line = link !== null && flow().links.find((each) => each.id === link);
    if (!line || isStill()) return;
    const animation = travel(traveler, line);
    const timer = setTimeout(() => setLit(null), travelTime);
    return () => {
      clearTimeout(timer);
      animation.cancel();
    };
  });

  const stopLater = () => setTimeout(() => setPlaying(false), answerTime);

  createEffect(
    () => ({ isOn: playing(), step: current(), ways: next() }),
    ({ isOn, step, ways }) => {
      if (!isOn || ways.length > 1) return;
      let timer = step
        ? setTimeout(() => {
            if (ways[0] && follow(ways[0], "play")) timer = stopLater();
            else setPlaying(false);
          }, readingTime(step))
        : stopLater();
      return () => clearTimeout(timer);
    },
  );

  const togglePlay = (event: MouseEvent) => {
    if (playing()) return setPlaying(false);
    const first = steps()[0];
    if (!first) return;
    if (currentId() !== null && next().length > 0) return setPlaying(true);
    if (go(first.id, "play", event)) setPlaying(true);
  };

  const goBack = (event: MouseEvent) => {
    setPlaying(false);
    const known = trail().filter((step) => byId().has(step));
    go(known.at(-1) ?? null, "previous-press", event, { trail: known.slice(0, -1) });
  };

  const showFlow = (event: MouseEvent) => {
    setPlaying(false);
    if (currentId() === null) setStage(null);
    else go(null, "flow-press", event);
  };

  const list = (parts: string[]) =>
    new Intl.ListFormat(locale() ?? "en", { type: "conjunction" }).format(parts);
  const leadsTo = (step: string) => {
    const ways = (links().get(step) ?? []).map(({ to, label }) => {
      const title = shown().find((each) => each.id === to)!.title;
      return label ? t("flowWalkthrough.labelled", { title, label }) : title;
    });
    return ways.length > 0
      ? t("flowWalkthrough.leadsTo", { steps: list(ways) })
      : t("flowWalkthrough.end");
  };

  const isNear = ({ from, to }: { from: string; to: string }) =>
    pointed() === from || pointed() === to;
  const isLit = (link: LinkPlace) => lit() === link.id || (isOverview() && isNear(link));
  const isQuiet = (link: LinkPlace) => isOverview() && pointed() !== null && !isNear(link);
  const isAside = (step: FlowStep) =>
    currentId() !== null ? step.id !== currentId() : stage() !== null && step.stage !== stage();

  const Screen = (screenProps: { step: T }) => (
    <Show
      when={screenProps.step.image}
      fallback={
        <Show
          when={merged.children}
          fallback={<div class="culmen-flow-walkthrough__text">{screenProps.step.description}</div>}
        >
          {(draw) => (
            <div class="culmen-flow-walkthrough__screen" inert>
              {draw()(screenProps.step)}
            </div>
          )}
        </Show>
      }
    >
      {(image) => (
        <img
          class="culmen-flow-walkthrough__image"
          src={image()}
          alt={screenProps.step.alt ?? ""}
          loading="lazy"
          draggable="false"
        />
      )}
    </Show>
  );

  const Inside = (insideProps: { card: StageCard }) => {
    const titles = () => insideProps.card.steps.map(({ title }) => title);
    return (
      <div class="culmen-flow-walkthrough__text">
        <span class="culmen-flow-walkthrough__count">
          {t("flowWalkthrough.screens", { count: titles().length })}
        </span>
        <For each={titles()} keyed={false}>
          {(title) => <span>{title()}</span>}
        </For>
      </div>
    );
  };

  return (
    <section
      {...rest}
      ref={[props.ref, (element) => (root = element)]}
      class={["culmen-flow-walkthrough", merged.class]}
      data-shape={merged.shape}
      data-view={currentId() !== null ? "step" : stage() !== null ? "stage" : "flow"}
      onFocusIn={(event) => {
        focus.enter(event);
        callHandler(props.onFocusIn, event);
      }}
      onFocusOut={(event) => {
        focus.leave();
        callHandler(props.onFocusOut, event);
      }}
    >
      <Show when={stages().length > 1}>
        <div class="culmen-flow-walkthrough__stages">
          <Stepper
            steps={stages().map((label) => ({ label }))}
            current={stages().indexOf(current()?.stage ?? stage() ?? "")}
            completedLabel={t("flowWalkthrough.earlier")}
          />
        </div>
      </Show>
      <div class="culmen-flow-walkthrough__view" ref={view}>
        <div
          class="culmen-flow-walkthrough__world"
          data-still={still() ? "" : undefined}
          style={{
            width: `${flow().width}px`,
            height: `${flow().height}px`,
            transform: `translate(${camera().x}px,${camera().y}px) scale(${camera().zoom})`,
          }}
        >
          <Show when={!inStages()}>
            <For each={flow().stages} keyed={(place) => place.stage}>
              {(place) => (
                <div class="culmen-flow-walkthrough__stage" style={placed(place())}>
                  <span class="culmen-flow-walkthrough__stage-name">{place().stage}</span>
                  <Show when={isOverview()}>
                    <button
                      class="culmen-flow-walkthrough__choose"
                      type="button"
                      aria-label={t("flowWalkthrough.open", { stage: place().stage })}
                      onClick={() => setStage(place().stage)}
                    />
                  </Show>
                </div>
              )}
            </For>
          </Show>
          <svg class="culmen-flow-walkthrough__links" aria-hidden="true">
            <For each={flow().links} keyed={(link) => link.id}>
              {(link) => (
                <path
                  class="culmen-flow-walkthrough__line"
                  d={link().path}
                  data-lit={isLit(link()) ? "" : undefined}
                  data-quiet={isQuiet(link()) ? "" : undefined}
                />
              )}
            </For>
          </svg>
          <ol class="culmen-flow-walkthrough__steps" role="list">
            <For each={shown()} keyed={(step) => step.id}>
              {(step, index) => (
                <li
                  class="culmen-flow-walkthrough__step"
                  style={placed(places().get(step().id)!)}
                  aria-current={currentId() === step().id ? "step" : undefined}
                  data-current={currentId() === step().id ? "" : undefined}
                  data-quiet={isAside(step()) ? "" : undefined}
                  onPointerEnter={() => setPointed(step().id)}
                  onPointerLeave={() => setPointed(null)}
                  onFocusIn={() => setPointed(step().id)}
                  onFocusOut={() => setPointed(null)}
                >
                  <p class="culmen-flow-walkthrough__title">
                    <span class="culmen-flow-walkthrough__number" aria-hidden="true">
                      {index() + 1}
                    </span>
                    {step().title}
                  </p>
                  <span class="culmen-flow-walkthrough__hint" id={`${id}-${index()}`}>
                    {leadsTo(step().id)}
                  </span>
                  <Show
                    when={cards().get(step().id)}
                    fallback={
                      <Show when={byId().get(step().id)}>
                        {(given) => <Screen step={given()} />}
                      </Show>
                    }
                  >
                    {(card) => <Inside card={card()} />}
                  </Show>
                  <Show when={currentId() === null && !isAside(step())}>
                    <button
                      class="culmen-flow-walkthrough__choose"
                      type="button"
                      aria-label={
                        cards().get(step().id)?.steps[0]?.stage
                          ? t("flowWalkthrough.open", { stage: step().title })
                          : t("flowWalkthrough.start", { title: step().title })
                      }
                      aria-describedby={`${id}-${index()}`}
                      onClick={(event) => {
                        const inside = cards().get(step().id)?.steps[0];
                        if (inside?.stage) return setStage(inside.stage);
                        setPlaying(false);
                        go(inside?.id ?? step().id, "step-press", event);
                      }}
                    />
                  </Show>
                </li>
              )}
            </For>
          </ol>
          <For each={flow().links.filter(({ label }) => label)} keyed={(link) => link.id}>
            {(link) => (
              <span
                class="culmen-flow-walkthrough__label"
                aria-hidden="true"
                style={{
                  transform: `translate(${link().middle[0]}px,${link().middle[1]}px) translate(-50%,-50%)`,
                }}
                data-lit={isLit(link()) ? "" : undefined}
                data-quiet={isQuiet(link()) ? "" : undefined}
              >
                {link().label}
              </span>
            )}
          </For>
          <span class="culmen-flow-walkthrough__traveler" ref={traveler} aria-hidden="true" />
        </div>
      </div>
      <div class="culmen-flow-walkthrough__footer">
        <div
          class="culmen-flow-walkthrough__caption"
          aria-live="polite"
          ref={createSpeaker(() => ({ level: "quiet", lasting: true }))}
        >
          <Show when={current()?.stage}>
            {(name) => (
              <p class="culmen-flow-walkthrough__place">
                {t("flowWalkthrough.place", {
                  stage: name(),
                  position: stages().indexOf(name()) + 1,
                  total: stages().length,
                })}
              </p>
            )}
          </Show>
          <p class="culmen-flow-walkthrough__name">
            {current()?.title ?? stage() ?? t("flowWalkthrough.wholeFlow")}
          </p>
          <p class="culmen-flow-walkthrough__description">
            {current()
              ? current()!.description
              : stage() !== null
                ? t("flowWalkthrough.choose")
                : t("flowWalkthrough.size", { count: steps().length })}
          </p>
        </div>
        <div class="culmen-flow-walkthrough__controls">
          <Show when={!isOverview()}>
            <Button variant="ghost" onClick={showFlow}>
              {t("flowWalkthrough.wholeFlow")}
            </Button>
          </Show>
          <Show when={isOverview() && isLong()}>
            <Button variant="outline" onClick={() => setAsked(inStages() ? "screens" : "stages")}>
              {t(inStages() ? "flowWalkthrough.showScreens" : "flowWalkthrough.showStages")}
            </Button>
          </Show>
          <Show when={currentId() !== null}>
            <Button variant="outline" onClick={goBack} onKeyDown={ignoreHeldEnter}>
              {t("flowWalkthrough.previous")}
            </Button>
          </Show>
          <Button
            ref={play}
            variant={currentId() === null ? "solid" : "outline"}
            startIcon={playing() ? pauseIcon : playIcon}
            onClick={togglePlay}
            onKeyDown={ignoreHeldEnter}
          >
            {t(playing() ? "flowWalkthrough.pause" : "flowWalkthrough.play")}
          </Button>
          <For each={next()} keyed={false}>
            {(link) => (
              <Button
                onClick={(event) => follow(link(), "next-press", event)}
                onKeyDown={ignoreHeldEnter}
              >
                {link().label ?? t("flowWalkthrough.next")}
              </Button>
            )}
          </For>
        </div>
      </div>
    </section>
  );
}
