import {
  RunStoreError,
  type RunPage,
  type RunSnapshot,
  type RunStore,
} from "../engines/runs/index.ts";

export interface HttpRunStoreOptions {
  url: string;
  snapshotUrl?: string;
  headers?: () => HeadersInit | Promise<HeadersInit>;
  fetch?: typeof fetch;
  longestSilence?: number;
}

const canRetry: ReadonlySet<number> = new Set([401, 408, 425, 429]);

const check = async (response: Response) => {
  if (response.ok) return response;
  const { status } = response;
  const message = `The run store answered ${status}.`;
  await response.body?.cancel();
  if (status === 410) throw new RunStoreError("gone", message);
  if (status >= 400 && status < 500 && !canRetry.has(status))
    throw new RunStoreError("refused", message);
  throw new Error(message);
};

const unlessAborted = <T>(signal: AbortSignal, work: () => Promise<T>) =>
  new Promise<T>((resolve, reject) => {
    signal.throwIfAborted();
    signal.addEventListener("abort", () => reject(signal.reason as Error), { once: true });
    work().then(resolve, reject);
  });

const mostKeptAlive = 60_000;

const dataIn = (block: string) =>
  block
    .split("\n")
    .filter((line) => line.startsWith("data:"))
    .map((line) => line.slice(5))
    .join("\n");

export function createHttpRunStore({
  url,
  snapshotUrl,
  headers = () => ({}),
  fetch: send = (...given) => fetch(...given),
  longestSilence = 45_000,
}: HttpRunStoreOptions): RunStore {
  const request = async (
    address: string | URL,
    init: RequestInit & { signal: AbortSignal },
    own: Record<string, string>,
  ) => {
    const all = new Headers(await unlessAborted(init.signal, async () => headers()));
    for (const [name, value] of Object.entries(own)) all.set(name, value);
    return check(await send(address, { ...init, headers: all }));
  };

  const inTime = (signal: AbortSignal) =>
    AbortSignal.any([signal, AbortSignal.timeout(longestSilence)]);

  const pageUrl = (from: number) => {
    const [address = "", query] = url.split("?");
    return `${address}?${query ? `${query}&` : ""}from=${from}`;
  };

  return {
    async *read(from, signal) {
      const silence = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const heard = () => {
        clearTimeout(timer);
        timer = setTimeout(
          () => silence.abort(new Error("The run store went silent.")),
          longestSilence,
        );
      };
      heard();
      try {
        const { body } = await request(
          pageUrl(from),
          { signal: AbortSignal.any([signal, silence.signal]), cache: "no-store" },
          { accept: "text/event-stream" },
        );
        if (!body) return;
        const reader = body.pipeThrough(new TextDecoderStream()).getReader();
        try {
          let text = "";
          for (;;) {
            const { done, value } = await reader.read();
            if (done) return;
            heard();
            text += value.replaceAll("\r", "");
            const blocks = text.split("\n\n");
            text = blocks.pop()!;
            for (const block of blocks) {
              const data = dataIn(block);
              if (data) yield JSON.parse(data) as RunPage;
            }
          }
        } finally {
          await reader.cancel().catch(() => undefined);
        }
      } finally {
        clearTimeout(timer);
      }
    },
    append: async (events) => {
      const body = new TextEncoder().encode(JSON.stringify({ events }));
      const response = await request(
        url,
        {
          method: "POST",
          body,
          signal: AbortSignal.timeout(longestSilence),
          keepalive: body.length < mostKeptAlive,
        },
        { "content-type": "application/json" },
      );
      const { positions } = (await response.json()) as { positions: number[] };
      return positions;
    },
    ...(snapshotUrl === undefined
      ? {}
      : {
          snapshot: async (signal) => {
            const response = await request(
              snapshotUrl,
              { signal: inTime(signal), cache: "no-store" },
              { accept: "application/json" },
            );
            return response.status === 204 ? undefined : ((await response.json()) as RunSnapshot);
          },
        }),
  };
}
