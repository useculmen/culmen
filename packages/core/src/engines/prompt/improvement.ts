import { fromText } from "@ui-sdk/core/token-input";
import { promptToText, type PromptValue } from "../../prompt.ts";
import type { PromptImprover } from "./types.ts";

export type ImprovementStage =
  | { status: "running"; text: string }
  | { status: "done"; before: PromptValue }
  | { status: "unchanged" | "failed" };

export const improvementMessages = {
  running: "promptEditor.improving",
  done: "promptEditor.improved",
  unchanged: "promptEditor.improveUnchanged",
  failed: "promptEditor.improveFailed",
} as const;

export const beforeImprovement = (stage: ImprovementStage): PromptValue | undefined =>
  stage.status === "done" ? stage.before : undefined;

export interface ImprovementOptions {
  value: () => PromptValue;
  improver: () => PromptImprover | undefined;
  write: (value: PromptValue) => boolean;
  onStage: (stage: ImprovementStage | undefined) => void;
  onStatus: (status: ImprovementStage["status"] | undefined) => void;
}

export function createImprovement({
  value,
  improver,
  write,
  onStage,
  onStatus,
}: ImprovementOptions) {
  let stage: ImprovementStage | undefined;
  let request: AbortController | undefined;
  let expected = "";
  const show = (next: ImprovementStage | undefined) => {
    if (stage === next) return;
    stage = next;
    onStage(next);
  };
  const move = (next: ImprovementStage) => {
    show(next);
    onStatus(next.status);
  };
  const end = () => {
    request?.abort();
    request = undefined;
    if (stage?.status === "running") onStatus(undefined);
    show(undefined);
  };
  const collect = async (result: ReturnType<PromptImprover>, signal: AbortSignal) => {
    if (!(Symbol.asyncIterator in result)) return result;
    let text = "";
    for await (const piece of result) {
      if (signal.aborted) break;
      text += piece;
      show({ status: "running", text });
    }
    return text;
  };
  const start = async () => {
    const improve = improver();
    if (!improve) return;
    end();
    const before = value();
    const text = promptToText(before);
    const { signal } = (request = new AbortController());
    expected = text;
    move({ status: "running", text: "" });
    try {
      const improved = (await collect(improve({ text, value: before }, signal), signal)).trim();
      if (signal.aborted) return;
      if (improved === "") return move({ status: "failed" });
      const next = fromText(improved);
      if (promptToText(next) === text) return move({ status: "unchanged" });
      expected = promptToText(next);
      if (write(next)) move({ status: "done", before });
      else end();
    } catch {
      if (!signal.aborted) move({ status: "failed" });
    }
  };
  return {
    start,
    end,
    follow: (next: PromptValue) => {
      if (stage && promptToText(next) !== expected) end();
    },
    dispose: () => request?.abort(),
  };
}
