import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

interface FormControl {
  readonly form: HTMLFormElement | null;
}

export function useFormReset(control: RefObject<FormControl | null>, follow: () => void) {
  const latest = useRef(follow);
  useLayoutEffect(() => {
    latest.current = follow;
  });
  useEffect(() => {
    const form = control.current?.form;
    const followLater = (event: Event) =>
      setTimeout(() => {
        if (!event.defaultPrevented && control.current) latest.current();
      });
    form?.addEventListener("reset", followLater);
    return () => form?.removeEventListener("reset", followLater);
  }, [control]);
}
