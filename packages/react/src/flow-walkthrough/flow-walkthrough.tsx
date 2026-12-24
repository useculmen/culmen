"use client";

import { flowWalkthroughMessages, keepEqual } from "@culmen/core";
import { changeFrom } from "@culmen/core/controls";
import {
  arrangeSteps,
  boxStyle,
  firstWalkthroughRoom,
  isNarrowRoom,
  isTooSmallToRead,
  readingTime,
  stageCards,
  stagesOf,
  stepLinks,
  travelAlong,
  uniqueSteps,
  walkthroughAnswerTime,
  walkthroughCamera,
  walkthroughScreens,
  walkthroughStageCard,
  walkthroughTravelTime,
  type FlowStep,
} from "@culmen/core/engines/walkthrough";
import { pauseIcon, playIcon } from "@culmen/icons";
import {
  memo,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { flushSync } from "react-dom";
import { Button } from "../button/button.tsx";
import { classes } from "../classes.ts";
import { useFocusReturn } from "../focus-return.ts";
import { useMessages } from "../locale/locale.tsx";
import { ignoreHeldEnter } from "../menu/held-enter.ts";
import { mergeRefs } from "../refs.ts";
import { useSpeaker } from "../speak.ts";
import { useStableActions } from "../stable-actions.ts";
import { Stepper } from "../stepper/stepper.tsx";
import { sameProps, useKept } from "../use-kept.ts";
import { Line, LinkLabel, Step } from "./flow-parts.tsx";
import { createMarks } from "./marked-lines.ts";
import type { FlowWalkthroughChangeReason, FlowWalkthroughProps } from "./types.ts";

interface StepMove {
  to: string | null;
  trail: readonly string[];
  link?: string;
}

const KeptLine = memo(Line, sameProps);
const KeptLabel = memo(LinkLabel, sameProps);
const KeptStep = memo(Step, sameProps) as typeof Step;

const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const lasting = () => ({ level: "quiet", lasting: true }) as const;

export function FlowWalkthrough<T extends FlowStep = FlowStep>({
  shape = "portrait",
  steps: given,
  step: givenStep,
  defaultStep,
  onStepChange,
  children,
  className,
  ref,
  onFocus,
  onBlur,
  ...rest
}: FlowWalkthroughProps<T>) {
  const { t, locale } = useMessages(flowWalkthroughMessages);
  const id = useId();
  const root = useRef<HTMLElement>(null);
  const attach = useMemo(() => mergeRefs(root, ref), [ref]);
  const view = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const traveler = useRef<HTMLSpanElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  const speaker = useSpeaker<HTMLDivElement>(lasting);

  const [marks] = useState(createMarks);
  const [room, setRoom] = useState(firstWalkthroughRoom);
  const [ownStep, setOwnStep] = useState(defaultStep ?? null);
  const [move, setMove] = useState<StepMove>();
  const [isPlaying, setPlaying] = useState(false);
  const [ownStage, setStage] = useState<string | null>(null);
  const [asked, setAsked] = useState<"stages" | "screens">("stages");

  const steps = useKept<readonly T[]>(uniqueSteps(given));
  const byId = new Map(given.toReversed().map((step) => [step.id, step]));
  const layout = useMemo(
    () => ({
      stages: stagesOf(steps),
      whole: arrangeSteps(steps, {
        screen: walkthroughScreens[shape],
        room,
        down: isNarrowRoom(room),
      }),
    }),
    [steps, shape, room],
  );
  const { stages, whole } = layout;
  const wantedStep = givenStep === undefined ? ownStep : givenStep;
  const current = steps.find((step) => step.id === wantedStep);
  const currentId = current?.id ?? null;

  const [arrival, setArrival] = useState<StepMove>({ to: currentId, trail: [] });
  if (arrival.to !== currentId) {
    setArrival(move?.to === currentId ? move : { to: currentId, trail: [] });
    setMove(undefined);
    setStage(null);
    if (currentId === null) setPlaying(false);
  }

  const stage = stages.find((name) => name === ownStage) ?? null;
  const isOverview = currentId === null && stage === null;
  const isLong = stages.length > 1 && isTooSmallToRead(whole, room);
  const inStages = isOverview && isLong && asked === "stages";
  const { shown, cards, flow, links } = useMemo(() => {
    const held = inStages ? stageCards(steps) : [];
    const drawn: readonly FlowStep[] = inStages ? held : steps;
    return {
      shown: drawn,
      cards: new Map(held.map((card) => [card.id, card])),
      flow: inStages
        ? arrangeSteps(drawn, {
            screen: walkthroughStageCard,
            room,
            down: isNarrowRoom(room),
            leastZoom: 0.5,
          })
        : whole,
      links: Map.groupBy(stepLinks(drawn), ({ from }) => from),
    };
  }, [inStages, steps, room, whole]);
  const next = links.get(currentId ?? "") ?? [];
  const places = new Map(flow.steps.map((place) => [place.id, place]));
  const camera = walkthroughCamera(flow, room, { step: currentId, stage });

  useLayoutEffect(() => {
    let frame = 0;
    const sizes = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = view.current!;
      world.current!.dataset["still"] = "";
      flushSync(() => setRoom((last) => keepEqual(last, { width, height })));
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          world.current?.removeAttribute("data-still");
        });
      });
    });
    sizes.observe(view.current!);
    return () => {
      sizes.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  const focus = useFocusReturn(root, JSON.stringify([currentId, stage, inStages]), play);

  useLayoutEffect(() => {
    if (!isOverview) view.current!.scrollTop = 0;
  }, [isOverview]);

  const go = (
    to: string | null,
    reason: FlowWalkthroughChangeReason,
    event?: Event,
    over?: Omit<StepMove, "to">,
  ) => {
    const details = changeFrom(reason, event);
    onStepChange?.(to, details);
    if (details.canceled) return false;
    setMove({ to, trail: [], ...over });
    setOwnStep(to);
    return true;
  };

  const follow = (link: { id: string; to: string }, reason: "next-press" | "play", event?: Event) =>
    go(link.to, reason, event, { trail: [...arrival.trail, currentId!], link: link.id });

  const lineOf = useEffectEvent((link: string) => flow.links.find((line) => line.id === link));

  useEffect(() => {
    marks.set({ pointed: null, lit: arrival.link ?? null });
    const line = arrival.link !== undefined && lineOf(arrival.link);
    if (!line || isStill()) return undefined;
    const animation = travelAlong(traveler.current!, line);
    const timer = setTimeout(() => marks.set({ lit: null }), walkthroughTravelTime);
    return () => {
      clearTimeout(timer);
      animation.cancel();
    };
  }, [arrival, marks]);

  const advance = useEffectEvent(() => {
    const [way] = next;
    return way !== undefined && follow(way, "play");
  });
  const ways = next.length;

  useEffect(() => {
    if (!isPlaying || ways > 1) return undefined;
    const stopLater = () => setTimeout(() => setPlaying(false), walkthroughAnswerTime);
    let timer = current
      ? setTimeout(() => {
          if (advance()) timer = stopLater();
          else setPlaying(false);
        }, readingTime(current))
      : stopLater();
    return () => clearTimeout(timer);
  }, [isPlaying, current, ways]);

  const togglePlay = ({ nativeEvent }: MouseEvent) => {
    const [first] = steps;
    if (isPlaying) setPlaying(false);
    else if (first && ((currentId !== null && ways > 0) || go(first.id, "play", nativeEvent)))
      setPlaying(true);
  };

  const goBack = ({ nativeEvent }: MouseEvent) => {
    setPlaying(false);
    const known = arrival.trail.filter((step) => byId.has(step));
    go(known.at(-1) ?? null, "previous-press", nativeEvent, { trail: known.slice(0, -1) });
  };

  const showFlow = ({ nativeEvent }: MouseEvent) => {
    setPlaying(false);
    if (currentId === null) setStage(null);
    else go(null, "flow-press", nativeEvent);
  };

  const actions = useStableActions({
    choose: (step: string, { nativeEvent }: MouseEvent) => {
      const inside = cards.get(step)?.steps[0];
      if (inside?.stage) {
        marks.set({ pointed: null });
        return setStage(inside.stage);
      }
      setPlaying(false);
      go(inside?.id ?? step, "step-press", nativeEvent);
    },
  });

  const list = new Intl.ListFormat(locale ?? "en", { type: "conjunction" });
  const leadsTo = (step: string) => {
    const titles = (links.get(step) ?? []).map(({ to, label }) => {
      const title = shown.find((each) => each.id === to)!.title;
      return label ? t("flowWalkthrough.labelled", { title, label }) : title;
    });
    return titles.length > 0
      ? t("flowWalkthrough.leadsTo", { steps: list.format(titles) })
      : t("flowWalkthrough.end");
  };

  return (
    <section
      {...rest}
      ref={attach}
      className={classes("culmen-flow-walkthrough", className)}
      data-shape={shape}
      data-view={currentId !== null ? "step" : stage !== null ? "stage" : "flow"}
      onFocus={(event) => {
        focus.enter(event);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        focus.leave();
        onBlur?.(event);
      }}
    >
      {stages.length > 1 && (
        <div className="culmen-flow-walkthrough__stages">
          <Stepper
            steps={stages.map((label) => ({ label }))}
            current={stages.indexOf(current?.stage ?? stage ?? "")}
            completedLabel={t("flowWalkthrough.earlier")}
          />
        </div>
      )}
      <div className="culmen-flow-walkthrough__view" ref={view}>
        <div
          className="culmen-flow-walkthrough__world"
          ref={world}
          data-still=""
          style={{
            width: `${flow.width}px`,
            height: `${flow.height}px`,
            transform: `translate(${camera.x}px,${camera.y}px) scale(${camera.zoom})`,
          }}
        >
          {!inStages &&
            flow.stages.map((place) => (
              <div
                key={place.stage}
                className="culmen-flow-walkthrough__stage"
                style={boxStyle(place)}
              >
                <span className="culmen-flow-walkthrough__stage-name">{place.stage}</span>
                {isOverview && (
                  <button
                    className="culmen-flow-walkthrough__choose"
                    type="button"
                    aria-label={t("flowWalkthrough.open", { stage: place.stage })}
                    onClick={() => setStage(place.stage)}
                  />
                )}
              </div>
            ))}
          <svg className="culmen-flow-walkthrough__links" aria-hidden="true">
            {flow.links.map((link) => (
              <KeptLine key={link.id} link={link} marks={marks} isOverview={isOverview} />
            ))}
          </svg>
          <ol className="culmen-flow-walkthrough__steps" role="list">
            {shown.map((step, index) => {
              const isAside =
                currentId !== null ? step.id !== currentId : stage !== null && step.stage !== stage;
              return (
                <KeptStep
                  key={step.id}
                  id={step.id}
                  title={step.title}
                  number={index + 1}
                  hint={leadsTo(step.id)}
                  hintId={`${id}-${index}`}
                  place={places.get(step.id)!}
                  step={byId.get(step.id)}
                  card={cards.get(step.id)}
                  draw={children}
                  isCurrent={currentId === step.id}
                  isQuiet={isAside}
                  canChoose={currentId === null && !isAside}
                  marks={marks}
                  onChoose={actions.choose}
                />
              );
            })}
          </ol>
          {flow.links.map(
            (link) =>
              link.label && (
                <KeptLabel key={link.id} link={link} marks={marks} isOverview={isOverview} />
              ),
          )}
          <span className="culmen-flow-walkthrough__traveler" ref={traveler} aria-hidden="true" />
        </div>
      </div>
      <div className="culmen-flow-walkthrough__footer">
        <div className="culmen-flow-walkthrough__caption" aria-live="polite" ref={speaker}>
          {current?.stage && (
            <p className="culmen-flow-walkthrough__place">
              {t("flowWalkthrough.place", {
                stage: current.stage,
                position: stages.indexOf(current.stage) + 1,
                total: stages.length,
              })}
            </p>
          )}
          <p className="culmen-flow-walkthrough__name">
            {current?.title ?? stage ?? t("flowWalkthrough.wholeFlow")}
          </p>
          <p className="culmen-flow-walkthrough__description">
            {current
              ? current.description
              : stage !== null
                ? t("flowWalkthrough.choose")
                : t("flowWalkthrough.size", { count: steps.length })}
          </p>
        </div>
        <div className="culmen-flow-walkthrough__controls">
          {!isOverview && (
            <Button variant="ghost" onClick={showFlow}>
              {t("flowWalkthrough.wholeFlow")}
            </Button>
          )}
          {isOverview && isLong && (
            <Button variant="outline" onClick={() => setAsked(inStages ? "screens" : "stages")}>
              {t(inStages ? "flowWalkthrough.showScreens" : "flowWalkthrough.showStages")}
            </Button>
          )}
          {currentId !== null && (
            <Button variant="outline" onClick={goBack} onKeyDown={ignoreHeldEnter}>
              {t("flowWalkthrough.previous")}
            </Button>
          )}
          <Button
            ref={play}
            variant={currentId === null ? "solid" : "outline"}
            startIcon={isPlaying ? pauseIcon : playIcon}
            onClick={togglePlay}
            onKeyDown={ignoreHeldEnter}
          >
            {t(isPlaying ? "flowWalkthrough.pause" : "flowWalkthrough.play")}
          </Button>
          {next.map((link, index) => (
            <Button
              key={index}
              onClick={({ nativeEvent }) => follow(link, "next-press", nativeEvent)}
              onKeyDown={ignoreHeldEnter}
            >
              {link.label ?? t("flowWalkthrough.next")}
            </Button>
          ))}
        </div>
      </div>
    </section>
  );
}
