import { createEffect, createSignal, onCleanup, untrack } from "solid-js";
import { promptToText, type InlineCompletionRequest, type PromptValue } from "@culmen/core";
import { fromText } from "@ui-sdk/solid/token-input";

export type PromptImprover = (
  request: InlineCompletionRequest,
  signal: AbortSignal,
) => AsyncIterable<string> | Promise<string>;

export type ImprovementStage =
  | { status: "running"; text: string }
  | { status: "done"; before: PromptValue }
  | { status: "unchanged" | "failed" };

export interface ImprovementOptions {
  value: () => PromptValue;
  improver: () => PromptImprover | undefined;
  write: (value: PromptValue) => boolean;
  onStage: (status: ImprovementStage["status"] | undefined) => void;
}

export function createImprovement({ value, improver, write, onStage }: ImprovementOptions) {
  const [stage, setStage] = createSignal<ImprovementStage>();
  let request: AbortController | undefined;
  let expected = "";
  const move = (next: ImprovementStage) => {
    setStage(next);
    onStage(next.status);
  };
  const end = () => {
    request?.abort();
    request = undefined;
    if (untrack(stage)?.status === "running") onStage(undefined);
    setStage(undefined);
  };
  const collect = async (result: ReturnType<PromptImprover>, signal: AbortSignal) => {
    if (!(Symbol.asyncIterator in result)) return result;
    let text = "";
    for await (const piece of result) {
      if (signal.aborted) break;
      text += piece;
      setStage({ status: "running", text });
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
  createEffect(
    () => promptToText(value()),
    (text) => {
      if (text !== expected) end();
    },
  );
  onCleanup(() => request?.abort());
  return { stage, start, end };
}
