import { zoomToFit, type Box, type FlowArrangement, type LinkPlace } from "./arrange.ts";

export interface WalkthroughRoom {
  width: number;
  height: number;
}

export const walkthroughScreens = {
  portrait: { width: 320, height: 456 },
  landscape: { width: 640, height: 448 },
} as const;

export const walkthroughStageCard = { width: 320, height: 300 };

export const firstWalkthroughRoom: WalkthroughRoom = { width: 1200, height: 560 };

export const walkthroughTravelTime = 1_200;

export const walkthroughAnswerTime = 5_000;

const tooSmall = 0.3;

export const isNarrowRoom = ({ width }: WalkthroughRoom) => width < 640;

const wholeZoom = (flow: WalkthroughRoom, room: WalkthroughRoom) =>
  zoomToFit(flow, isNarrowRoom(room) ? { ...room, height: Infinity } : room);

export const isTooSmallToRead = (flow: WalkthroughRoom, room: WalkthroughRoom) =>
  wholeZoom(flow, room) < tooSmall;

export const walkthroughCamera = (
  flow: FlowArrangement,
  room: WalkthroughRoom,
  { step, stage }: { step: string | null; stage: string | null },
) => {
  const { width, height } = room;
  const onStep = step === null ? undefined : flow.steps.find(({ id }) => id === step);
  const near = onStep ?? flow.stages.find((place) => place.stage === stage);
  if (!near) {
    const zoom = wholeZoom(flow, room);
    return {
      zoom,
      x: (width - flow.width * zoom) / 2,
      y: Math.max(0, (height - flow.height * zoom) / 2),
    };
  }
  const above = onStep ? 36 : 0;
  const zoom = zoomToFit(near, { width: width - 32, height: height - 40 - 2 * above });
  return {
    zoom,
    x: width / 2 - (near.x + near.width / 2) * zoom,
    y: (height + above) / 2 - (near.y + near.height / 2) * zoom,
  };
};

export const boxStyle = ({ x, y, width, height }: Box) => ({
  transform: `translate(${x}px,${y}px)`,
  width: `${width}px`,
  height: `${height}px`,
});

export const travelAlong = (element: HTMLElement, { points }: LinkPlace) => {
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
    { duration: walkthroughTravelTime, easing: "ease-in-out" },
  );
};
