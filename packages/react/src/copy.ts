import { useEffect, useRef, useState } from "react";
import { useKeptCallback } from "./use-kept.ts";

export function useCopy(text: string, copied: string) {
  const [status, setStatus] = useState("");
  const reset = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(reset.current), []);
  const copy = useKeptCallback(async () => {
    await navigator.clipboard.writeText(text);
    setStatus(copied);
    clearTimeout(reset.current);
    reset.current = setTimeout(() => setStatus(""), 2000);
  });
  return { status, copy };
}
