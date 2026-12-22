export type ChangeSource =
  | "mouse"
  | "touch"
  | "pen"
  | "keyboard"
  | "virtual"
  | "programmatic"
  | "agent";

export interface ChangeDetails<Reason extends string = string> {
  reason: Reason;
  source: ChangeSource;
  event?: Event | undefined;
  agentId?: string | undefined;
  cancel: () => void;
  readonly canceled: boolean;
}

export interface ChangeOrigin {
  source?: ChangeSource;
  event?: Event | undefined;
  agentId?: string;
}

let acting: ChangeOrigin | undefined;

export const changeAs = <T>(origin: ChangeOrigin, run: () => T): T => {
  const outer = acting;
  acting = origin;
  try {
    return run();
  } finally {
    acting = outer;
  }
};

export const createChange = <const Reason extends string>(
  reason: Reason,
  origin: ChangeOrigin = {},
): ChangeDetails<Reason> => {
  let canceled = false;
  return {
    source: "programmatic",
    ...origin,
    ...acting,
    reason,
    cancel: () => {
      canceled = true;
    },
    get canceled() {
      return canceled;
    },
  };
};

export const attributeChange = <D extends ChangeDetails>(details: D): D =>
  acting
    ? Object.defineProperty({ ...details, ...acting }, "canceled", {
        get: () => details.canceled,
        enumerable: true,
      })
    : details;

export type Changer = "person" | "agent" | "app";

export const changedBy = ({ source }: Pick<ChangeDetails, "source">): Changer =>
  source === "agent" ? "agent" : source === "programmatic" ? "app" : "person";
