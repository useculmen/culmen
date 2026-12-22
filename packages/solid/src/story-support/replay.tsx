import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import iconSprite from "@culmen/icons/sprite.svg?url";
import { createSignal, onCleanup } from "solid-js";
import { Button } from "../button/button.tsx";
import { Icon, IconProvider } from "../icon/icon.tsx";

export interface Replay {
  text: () => string;
  streaming: () => boolean;
  start: () => void;
  stop: () => void;
}

const chunks = (text: string, calm: boolean) =>
  (text.match(calm ? /[^\n]*\n*/g : /\S+\s*/g) ?? []).filter(Boolean);

export function createReplay(full: string, delay = 45): Replay {
  const [text, setText] = createSignal(full);
  const [streaming, setStreaming] = createSignal(false);
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    clearInterval(timer);
    setStreaming(false);
  };
  onCleanup(() => clearInterval(timer));
  const start = () => {
    clearInterval(timer);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const steps = chunks(full, calm);
    let shown = "";
    let step = 0;
    setText("");
    setStreaming(true);
    timer = setInterval(
      () => {
        shown += steps[step++] ?? "";
        setText(shown);
        if (step >= steps.length) stop();
      },
      calm ? delay * 10 : delay,
    );
  };
  return { text, streaming, start, stop };
}

export function ReplayButton(props: { replay: Replay; children: string }) {
  return (
    <IconProvider sprite={iconSprite}>
      <Button variant="outline" size="sm" onClick={() => props.replay.start()}>
        <Icon icon="play" size="sm" decorative /> {props.children}
      </Button>
    </IconProvider>
  );
}
