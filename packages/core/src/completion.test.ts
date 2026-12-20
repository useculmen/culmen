import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createInlineCompletion, type InlineCompletionProvider } from "./completion.ts";
import type { PromptValue } from "./prompt.ts";

const deferred = () => {
  let resolve!: (text: string | undefined) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<string | undefined>((ok, fail) => {
    resolve = ok;
    reject = fail;
  });
  return { promise, resolve, reject };
};

const setup = (provider: InlineCompletionProvider, delay?: number) => {
  const completion = createInlineCompletion(provider, delay === undefined ? {} : { delay });
  const seen: string[] = [];
  completion.subscribe((text) => seen.push(text));
  return { completion, seen };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("inline completion requests", () => {
  it("asks once typing pauses for the delay, with the value and its codec text", async () => {
    const provider = vi.fn(async () => " world");
    const { completion, seen } = setup(provider);
    const value: PromptValue = ["Ask ", { type: "mention", value: "ada", label: "Ada" }, " hello"];
    completion.update(["Ask"], true);
    await vi.advanceTimersByTimeAsync(200);
    completion.update(value, true);
    await vi.advanceTimersByTimeAsync(249);
    expect(provider).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(provider).toHaveBeenCalledExactlyOnceWith(
      { text: "Ask [@Ada](mention:ada) hello", value },
      expect.any(AbortSignal),
    );
    expect(completion.current()).toBe(" world");
    expect(seen).toEqual([" world"]);
  });

  it("takes its own delay", async () => {
    const provider = vi.fn(async () => "!");
    const { completion } = setup(provider, 50);
    completion.update(["Hi"], true);
    await vi.advanceTimersByTimeAsync(50);
    expect(completion.current()).toBe("!");
  });

  it("asks nothing for empty text or when a completion may not show", async () => {
    const provider = vi.fn(async () => "x");
    const { completion } = setup(provider);
    completion.update([], true);
    completion.update(["  \n"], true);
    completion.update(["Hello"], false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(provider).not.toHaveBeenCalled();
  });

  it("aborts the request in flight on the next update and keeps at most one", async () => {
    const signals: AbortSignal[] = [];
    const provider = vi.fn((_: unknown, signal: AbortSignal) => {
      signals.push(signal);
      return deferred().promise;
    });
    const { completion } = setup(provider);
    for (const text of ["H", "He", "Hel"]) {
      completion.update([text], true);
      await vi.advanceTimersByTimeAsync(250);
    }
    expect(signals.map((signal) => signal.aborted)).toEqual([true, true, false]);
    completion.update(["Hel"], false);
    expect(signals[2]!.aborted).toBe(true);
  });

  it("never shows a result for text that changed since the request started", async () => {
    const replies = [deferred(), deferred()];
    let call = 0;
    const { completion, seen } = setup(() => replies[call++]!.promise);
    completion.update(["Hello"], true);
    await vi.advanceTimersByTimeAsync(250);
    completion.update(["Hello there"], true);
    replies[0]!.resolve(" world");
    await vi.advanceTimersByTimeAsync(0);
    expect(completion.current()).toBe("");
    await vi.advanceTimersByTimeAsync(250);
    replies[1]!.resolve(", friend");
    await vi.advanceTimersByTimeAsync(0);
    expect(seen).toEqual([", friend"]);
  });

  it("drops a result whose text no longer matches even when the provider ignores the abort", async () => {
    const reply = deferred();
    const { completion } = setup(() => reply.promise);
    completion.update(["Hello"], true);
    await vi.advanceTimersByTimeAsync(250);
    completion.update(["Hello"], false);
    completion.update(["Help"], false);
    reply.resolve(" me");
    await vi.advanceTimersByTimeAsync(0);
    expect(completion.current()).toBe("");
  });

  it("shows nothing for a completion of only whitespace or none at all", async () => {
    const replies = ["  \n\t", undefined, ""];
    const { completion, seen } = setup(async () => replies.shift());
    for (const text of ["a", "ab", "abc"]) {
      completion.update([text], true);
      await vi.advanceTimersByTimeAsync(250);
    }
    expect(seen).toEqual([]);
  });

  it("stays empty, without an unhandled rejection, when the provider throws or rejects", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      const providers: InlineCompletionProvider[] = [
        () => {
          throw new Error("offline");
        },
        () => Promise.reject(new Error("rate limited")),
      ];
      for (const provider of providers) {
        const { completion, seen } = setup(provider);
        completion.update(["Hello"], true);
        await vi.advanceTimersByTimeAsync(250);
        expect(completion.current()).toBe("");
        expect(seen).toEqual([]);
      }
      await vi.advanceTimersByTimeAsync(0);
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
    }
  });
});

const showing = async (text: string, completion: string) => {
  const provider = vi.fn(async () => completion);
  const shown = setup(provider);
  shown.completion.update([text], true);
  await vi.advanceTimersByTimeAsync(250);
  expect(shown.completion.current()).toBe(completion);
  provider.mockClear();
  return { ...shown, provider };
};

describe("inline completion state", () => {
  it("clears on an update that does not type into it", async () => {
    const { completion, seen } = await showing("Hello", " world");
    completion.update(["Hello!"], true);
    expect(completion.current()).toBe("");
    expect(seen).toEqual([" world", ""]);
  });

  it("clears when it may no longer show, as on a caret move or blur", async () => {
    const { completion } = await showing("Hello", " world");
    completion.update(["Hello"], false);
    expect(completion.current()).toBe("");
  });

  it("keeps the rest when the text typed matches it, and when nothing changed", async () => {
    const { completion, provider, seen } = await showing("Hello", " world");
    completion.update(["Hello"], true);
    completion.update(["Hello w"], true);
    completion.update(["Hello wo"], true);
    expect(completion.current()).toBe("rld");
    expect(seen).toEqual([" world", "orld", "rld"]);
    completion.update(["Hello world"], true);
    expect(completion.current()).toBe("");
    await vi.advanceTimersByTimeAsync(250);
    expect(provider).toHaveBeenCalledOnce();
  });

  it("accepts the whole completion, and asks again only after more typing", async () => {
    const { completion, provider } = await showing("Hello", " world");
    expect(completion.accept()).toBe(" world");
    expect(completion.current()).toBe("");
    completion.update(["Hello world"], true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(provider).not.toHaveBeenCalled();
    completion.update(["Hello world!"], true);
    await vi.advanceTimersByTimeAsync(250);
    expect(provider).toHaveBeenCalledOnce();
  });

  it("accepts one word at a time with its leading space and keeps the rest", async () => {
    const { completion, provider } = await showing("Hello", " big, wide world.");
    const words: string[] = [];
    while (completion.current()) {
      words.push(completion.acceptWord());
      completion.update([`Hello${words.join("")}`], true);
    }
    expect(words).toEqual([" big", ", wide", " world", "."]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(provider).not.toHaveBeenCalled();
  });

  it("splits words without spaces, such as Japanese", async () => {
    const { completion } = await showing("明日の", "天気は晴れです");
    expect(completion.acceptWord()).toBe("天気");
    expect(completion.current()).toBe("は晴れです");
  });

  it("falls back to whitespace when the runtime has no word segmenter", async () => {
    vi.stubGlobal("Intl", { ...Intl, Segmenter: undefined });
    const { completion } = await showing("Hello", "  big, wide");
    expect(completion.acceptWord()).toBe("  big,");
    expect(completion.current()).toBe(" wide");
  });

  it("dismisses until the text changes", async () => {
    const { completion, provider } = await showing("Hello", " world");
    completion.dismiss();
    expect(completion.current()).toBe("");
    completion.update(["Hello"], true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(provider).not.toHaveBeenCalled();
    completion.update(["Hello!"], true);
    await vi.advanceTimersByTimeAsync(250);
    expect(provider).toHaveBeenCalledOnce();
  });

  it("aborts the request and the timer on dismiss and dispose", async () => {
    const signals: AbortSignal[] = [];
    const provider = vi.fn((_: unknown, signal: AbortSignal) => {
      signals.push(signal);
      return deferred().promise;
    });
    const { completion, seen } = setup(provider);
    completion.update(["Hello"], true);
    await vi.advanceTimersByTimeAsync(250);
    completion.dismiss();
    expect(signals[0]!.aborted).toBe(true);
    completion.update(["Hello!"], true);
    completion.dispose();
    await vi.advanceTimersByTimeAsync(1000);
    expect(provider).toHaveBeenCalledOnce();
    expect(seen).toEqual([]);
  });

  it("stops telling a listener that unsubscribed", async () => {
    const completion = createInlineCompletion(async () => " world");
    const listener = vi.fn();
    const unsubscribe = completion.subscribe(listener);
    unsubscribe();
    completion.update(["Hello"], true);
    await vi.advanceTimersByTimeAsync(250);
    expect(completion.current()).toBe(" world");
    expect(listener).not.toHaveBeenCalled();
  });
});
