"use client";

import { flowWalkthroughMessages } from "@culmen/core";
import {
  boxStyle,
  type Box,
  type FlowStep,
  type LinkPlace,
  type StageCard,
} from "@culmen/core/engines/walkthrough";
import { memo, type MouseEvent, type ReactNode } from "react";
import { useMessages } from "../locale/locale.tsx";
import { sameProps } from "../use-kept.ts";
import { useMark, type MarkStore } from "./marked-lines.ts";

interface LinkProps {
  link: LinkPlace;
  marks: MarkStore;
  isOverview: boolean;
}

export function Line({ link, marks, isOverview }: LinkProps) {
  return (
    <path
      className="culmen-flow-walkthrough__line"
      d={link.path}
      {...useMark(marks, link, isOverview)}
    />
  );
}

export function LinkLabel({ link, marks, isOverview }: LinkProps) {
  const [x, y] = link.middle;
  return (
    <span
      className="culmen-flow-walkthrough__label"
      aria-hidden="true"
      style={{ transform: `translate(${x}px,${y}px) translate(-50%,-50%)` }}
      {...useMark(marks, link, isOverview)}
    >
      {link.label}
    </span>
  );
}

type Draw<T> = ((step: T) => ReactNode) | undefined;

function ScreenParts<T extends FlowStep>({ step, draw }: { step: T; draw: Draw<T> }) {
  if (step.image)
    return (
      <img
        className="culmen-flow-walkthrough__image"
        src={step.image}
        alt={step.alt ?? ""}
        loading="lazy"
        draggable={false}
      />
    );
  return draw ? (
    <div className="culmen-flow-walkthrough__screen" inert>
      {draw(step)}
    </div>
  ) : (
    <div className="culmen-flow-walkthrough__text">{step.description}</div>
  );
}

const Screen = memo(ScreenParts, sameProps) as typeof ScreenParts;

function Inside({ card }: { card: StageCard }) {
  const { t } = useMessages(flowWalkthroughMessages);
  return (
    <div className="culmen-flow-walkthrough__text">
      <span className="culmen-flow-walkthrough__count">
        {t("flowWalkthrough.screens", { count: card.steps.length })}
      </span>
      {card.steps.map(({ id, title }) => (
        <span key={id}>{title}</span>
      ))}
    </div>
  );
}

interface StepProps<T extends FlowStep> {
  id: string;
  title: string;
  number: number;
  hint: string;
  hintId: string;
  place: Box;
  step: T | undefined;
  card: StageCard | undefined;
  draw: Draw<T>;
  isCurrent: boolean;
  isQuiet: boolean;
  canChoose: boolean;
  marks: MarkStore;
  onChoose: (id: string, event: MouseEvent) => void;
}

export function Step<T extends FlowStep>({
  id,
  title,
  number,
  hint,
  hintId,
  place,
  step,
  card,
  draw,
  isCurrent,
  isQuiet,
  canChoose,
  marks,
  onChoose,
}: StepProps<T>) {
  const { t } = useMessages(flowWalkthroughMessages);
  const point = () => marks.set({ pointed: id });
  const leave = () => marks.set({ pointed: null });
  return (
    <li
      className="culmen-flow-walkthrough__step"
      style={boxStyle(place)}
      aria-current={isCurrent ? "step" : undefined}
      data-current={isCurrent ? "" : undefined}
      data-quiet={isQuiet ? "" : undefined}
      onPointerEnter={point}
      onPointerLeave={leave}
      onFocus={point}
      onBlur={leave}
    >
      <p className="culmen-flow-walkthrough__title">
        <span className="culmen-flow-walkthrough__number" aria-hidden="true">
          {number}
        </span>
        {title}
      </p>
      <span className="culmen-flow-walkthrough__hint" id={hintId}>
        {hint}
      </span>
      {card ? <Inside card={card} /> : step && <Screen step={step} draw={draw} />}
      {canChoose && (
        <button
          className="culmen-flow-walkthrough__choose"
          type="button"
          aria-label={
            card?.steps[0]?.stage
              ? t("flowWalkthrough.open", { stage: title })
              : t("flowWalkthrough.start", { title })
          }
          aria-describedby={hintId}
          onClick={(event) => onChoose(id, event)}
        />
      )}
    </li>
  );
}
