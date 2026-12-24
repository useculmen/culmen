import "@culmen/css/button.css";
import "@culmen/css/icon.css";
import { replaySteps } from "@culmen/conformance/samples/replay-steps";
import { useEffect, useRef, useState } from "react";
import { Button } from "../button/button.tsx";
import { Icon } from "../icon/icon.tsx";

export interface Replay {
  text: string;
  streaming: boolean;
  start: () => void;
  stop: () => void;
}

export function useReplay(full: string, delay = 45): Replay {
  const [text, setText] = useState(full);
  const [streaming, setStreaming] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  useEffect(() => () => clearInterval(timer.current), []);
  const stop = () => {
    clearInterval(timer.current);
    setStreaming(false);
  };
  const start = () => {
    clearInterval(timer.current);
    const { steps, every } = replaySteps(full, delay);
    let step = 0;
    setText("");
    setStreaming(true);
    timer.current = setInterval(() => {
      step += 1;
      setText(steps.slice(0, step).join(""));
      if (step >= steps.length) stop();
    }, every);
  };
  return { text, streaming, start, stop };
}

export function ReplayButton({ replay, children }: { replay: Replay; children: string }) {
  return (
    <Button variant="outline" size="sm" onClick={replay.start}>
      <Icon icon="play" size="sm" decorative /> {children}
    </Button>
  );
}
