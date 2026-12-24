import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import { replaySteps } from "@culmen/conformance/samples/replay-steps";
import { createSignal, onCleanup } from "solid-js";
import { Button } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";

export interface Replay {
  text: () => string;
  streaming: () => boolean;
  start: () => void;
  stop: () => void;
}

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
    const { steps, every } = replaySteps(full, delay);
    let shown = "";
    let step = 0;
    setText("");
    setStreaming(true);
    timer = setInterval(() => {
      shown += steps[step++] ?? "";
      setText(shown);
      if (step >= steps.length) stop();
    }, every);
  };
  return { text, streaming, start, stop };
}

export function ReplayButton(props: { replay: Replay; children: string }) {
  return (
    <Button variant="outline" size="sm" onClick={() => props.replay.start()}>
      <Icon icon="play" size="sm" decorative /> {props.children}
    </Button>
  );
}
