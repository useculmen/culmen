export const speechPriorities = ["now", "next", "whenever"] as const;

export type SpeechPriority = (typeof speechPriorities)[number];

export const speechLevels = ["quiet", "brief", "full"] as const;

export type SpeechLevel = (typeof speechLevels)[number];

export interface SpeechOptions {
  priority?: SpeechPriority;
  level?: SpeechLevel;
  topic?: unknown;
  full?: string;
  lang?: string;
}

export interface Spoken {
  text: string;
  priority: SpeechPriority;
}

export interface Announcer {
  say: (text: string, options?: SpeechOptions) => () => void;
  hold: () => () => void;
  interrupt: () => void;
  repeat: () => void;
  history: () => readonly Spoken[];
  level: () => SpeechLevel;
  setLevel: (level: SpeechLevel) => void;
}

export type Speak = (text: string, options: { urgent: boolean; lang?: string }) => void;

interface Speech extends Spoken {
  topic: unknown;
  since: number;
  at: number;
  level: SpeechLevel;
  lang: string | undefined;
}

const gather = 100;
const kept = 20;
const repeated = Symbol("repeated");
const longestUrgentWait = 1500;
const patience: Record<SpeechPriority, number> = {
  now: Number.POSITIVE_INFINITY,
  next: Number.POSITIVE_INFINITY,
  whenever: 5000,
};

const readingTime = (text: string) => Math.min(400 + text.length * 60, 8000);

const rank = (priority: SpeechPriority) => speechPriorities.indexOf(priority);

export function createAnnouncer(speak: Speak): Announcer {
  let level: SpeechLevel = "brief";
  let waiting: Speech[] = [];
  let past: Speech[] = [];
  let holds = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let current:
    | { urgent: boolean; topic: unknown; from: number; until: number; isCut: boolean }
    | undefined;

  const isUpdate = ({ topic }: Speech) => topic !== undefined && topic === current?.topic;

  const isAnswer = (speech: Speech) =>
    current?.isCut === true &&
    speech.priority === "next" &&
    (speech.level === "quiet" || isUpdate(speech));

  const place = (speech: Speech) => rank(speech.priority) - (isAnswer(speech) ? 0.5 : 0);

  const freeAt = (speech: Speech) => {
    if (!current || isAnswer(speech)) return 0;
    if (speech.priority !== "now") return current.until;
    if (isUpdate(speech)) return 0;
    return current.urgent ? Math.min(current.until, current.from + longestUrgentWait) : 0;
  };

  const nextUp = () =>
    waiting
      .filter(({ priority }) => holds === 0 || priority === "now")
      .reduce<Speech | undefined>(
        (best, speech) => (best && place(best) <= place(speech) ? best : speech),
        undefined,
      );

  const schedule = () => {
    clearTimeout(timer);
    const speech = nextUp();
    if (!speech) return;
    const now = performance.now();
    timer = setTimeout(sayNext, Math.max(freeAt(speech), speech.since + gather) - now);
  };

  const sayNext = () => {
    const now = performance.now();
    waiting = waiting.filter(({ at, priority }) => now - at <= patience[priority]);
    const speech = nextUp();
    if (speech && freeAt(speech) <= now) {
      waiting = waiting.filter((other) => other !== speech);
      past = [...past, speech].slice(-kept);
      const urgent = speech.priority === "now";
      current = {
        urgent,
        topic: speech.topic,
        isCut: false,
        from: now,
        until: now + readingTime(speech.text),
      };
      speak(speech.text, { urgent, ...(speech.lang && { lang: speech.lang }) });
    }
    schedule();
  };

  return {
    say(brief, { priority = "next", level: needs = "brief", topic, full, lang } = {}) {
      const text = ((level === "full" && full) || brief).replaceAll(/\s+/g, " ").trim();
      if (text === "") return () => {};
      const now = performance.now();
      const speech: Speech = { text, priority, topic, since: now, at: now, level: needs, lang };
      const same = waiting.find((other) => topic !== undefined && other.topic === topic);
      const isWanted = speechLevels.indexOf(needs) <= speechLevels.indexOf(level);
      if (same) {
        speech.since = same.since;
        speech.priority = speechPriorities[Math.min(rank(priority), rank(same.priority))]!;
        waiting = waiting.flatMap((other) => (other !== same ? other : isWanted ? speech : []));
      } else if (isWanted) waiting = [...waiting, speech];
      schedule();
      return () => {
        waiting = waiting.filter((other) => other !== speech);
        schedule();
      };
    },
    hold() {
      let held = true;
      holds += 1;
      return () => {
        if (!held) return;
        held = false;
        holds -= 1;
        if (holds > 0) return;
        schedule();
      };
    },
    interrupt() {
      if (!current) return;
      current.isCut = true;
      schedule();
    },
    repeat() {
      const last = past.at(-1);
      if (!last || waiting.some(({ topic }) => topic === repeated)) return;
      past = past.slice(0, -1);
      const now = performance.now();
      waiting = [
        ...waiting,
        { ...last, topic: repeated, priority: "now", since: now - gather, at: now },
      ];
      schedule();
    },
    history: () => past.map(({ text, priority }) => ({ text, priority })),
    level: () => level,
    setLevel(next) {
      level = next;
    },
  };
}

const shownFor = 7000;

const isApple = () => /Mac|iPhone|iPad|iPod/.test(navigator.platform);

const hidden =
  "position:fixed;inset-block-start:0;inset-inline-start:0;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap";

const createVoice = (doc: Document) => {
  const regions = (["polite", "assertive"] as const).map((politeness) => {
    const region = doc.createElement("div");
    region.setAttribute("role", politeness === "polite" ? "status" : "alert");
    region.setAttribute("aria-live", politeness);
    region.setAttribute("aria-atomic", "true");
    region.dataset["culmenAnnouncer"] = politeness;
    region.style.cssText = hidden;
    return region;
  });
  const timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
  const place = () => {
    const modal = [...doc.querySelectorAll('[aria-modal="true"], dialog:modal')]
      .filter((element) => element.checkVisibility() && !element.matches("[data-ending-style]"))
      .at(-1);
    const home = modal ?? doc.body;
    for (const region of regions) {
      if (region.parentNode === home) continue;
      region.textContent = "";
      home.append(region);
    }
  };
  const write = (region: HTMLElement, text: string, after: number, then?: () => void) => {
    clearTimeout(timers.get(region));
    timers.set(
      region,
      setTimeout(() => {
        if (text !== "") place();
        region.textContent = text;
        then?.();
      }, after),
    );
  };
  const speak: Speak = (text, { urgent, lang }) => {
    place();
    const region = regions[urgent ? 1 : 0]!;
    if (lang) region.lang = lang;
    else region.removeAttribute("lang");
    if (!isApple() && "ariaNotify" in region && typeof region.ariaNotify === "function") {
      region.ariaNotify(text, { priority: urgent ? "high" : "normal" });
      return;
    }
    region.textContent = "";
    write(region, text, gather, () => write(region, "", shownFor));
  };
  return { place, speak };
};

const joinPrimitives = (doc: Document, announcer: Announcer) => {
  const name = "data-ui-sdk-announcer";
  const isToast = (text: string) =>
    [...doc.querySelectorAll(".culmen-toast__title")].some(
      ({ textContent: title }) => title && text.includes(title.trim()),
    );
  const texts = new MutationObserver((records) => {
    for (const region of new Set(records.map(({ target }) => target as Element))) {
      const text = region.textContent;
      if (!text) continue;
      const priority = region.getAttribute(name) === "assertive" ? "now" : "next";
      announcer.say(text, {
        priority,
        ...(!isToast(text) && { topic: `${name}-${priority}`, level: "quiet" }),
      });
    }
  });
  const join = (nodes: Iterable<Node>) => {
    for (const node of nodes) {
      if (!(node instanceof Element) || !node.hasAttribute(name)) continue;
      node.removeAttribute("role");
      node.setAttribute("aria-live", "off");
      node.setAttribute("aria-hidden", "true");
      texts.observe(node, { childList: true });
    }
  };
  join(doc.body.children);
  new MutationObserver((records) => {
    for (const { addedNodes } of records) join(addedNodes);
  }).observe(doc.body, { childList: true });
};

const shared = Symbol.for("@culmen/core/announcer");

export const sharedAnnouncer = (doc: Document = document): Announcer => {
  const holder = doc as Document & { [shared]?: Announcer };
  if (!holder[shared]) {
    const voice = createVoice(doc);
    voice.place();
    holder[shared] = createAnnouncer(voice.speak);
    joinPrimitives(doc, holder[shared]);
    doc.addEventListener("keydown", holder[shared].interrupt, { capture: true, passive: true });
  }
  return holder[shared];
};

export const announce = (
  text: string,
  { from, ...options }: SpeechOptions & { from?: Element } = {},
) => {
  const lang = from?.closest<HTMLElement>("[lang]")?.lang;
  return sharedAnnouncer(from?.ownerDocument).say(text, { ...(lang && { lang }), ...options });
};

export const muteLiveRegion = (element: Element) => {
  sharedAnnouncer(element.ownerDocument);
  element.setAttribute("aria-live", "off");
};

export const readableText = (node: Node, skip = "[aria-hidden='true'], [hidden]"): string => {
  if (node instanceof Text) return node.data;
  if (node instanceof HTMLBRElement) return " ";
  if (!(node instanceof HTMLElement) || node.matches(skip)) return "";
  const text = [...node.childNodes].map((child) => readableText(child, skip)).join("");
  return getComputedStyle(node).display === "inline" ? text : ` ${text} `;
};

export interface RegionOptions extends SpeechOptions {
  lasting?: boolean;
}

const createFollower = (
  element: HTMLElement,
  options: () => RegionOptions,
  text: () => string | undefined,
) => {
  muteLiveRegion(element);
  let last: { topic: unknown; lasting: boolean | undefined; withdraw: () => void } | undefined;
  const say = () => {
    const words = element.checkVisibility() ? text() : "";
    if (words === undefined) return;
    const { lasting, ...given } = options();
    const next = { topic: element, from: element, ...given };
    if (last && last.topic !== next.topic) last.withdraw();
    const isLasting = lasting ?? (next.topic !== undefined && next.level !== "quiet");
    if (words.trim() === "" && isLasting) last?.withdraw();
    last = { topic: next.topic, lasting, withdraw: words ? announce(words, next) : () => {} };
  };
  const observer = new MutationObserver(say);
  observer.observe(element, { characterData: true, childList: true, subtree: true });
  return {
    say,
    stop: () => {
      observer.disconnect();
      if (last?.lasting) last.withdraw();
    },
  };
};

export const announceChanges = (
  element: HTMLElement,
  options: () => RegionOptions = () => ({}),
  text: () => string | undefined = () => readableText(element),
) => createFollower(element, options, text).stop;

export const announceContents = (
  element: HTMLElement,
  options: () => RegionOptions = () => ({}),
  text: () => string | undefined = () => readableText(element),
) => {
  const follower = createFollower(element, () => ({ lasting: true, ...options() }), text);
  follower.say();
  return follower.stop;
};

export const announceNews = (element: HTMLElement, level: SpeechLevel = "brief") => {
  const read = () =>
    [...element.childNodes]
      .map((node) => readableText(node, "[aria-hidden='true'], [hidden], [aria-live='off']"))
      .join("");
  let before = read();
  return announceChanges(
    element,
    () => ({ level, lasting: true }),
    () => {
      const text = read();
      if (text === before) return;
      before = text;
      return text;
    },
  );
};
