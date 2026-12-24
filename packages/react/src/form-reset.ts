import { useEffect, useEffectEvent, type RefObject } from "react";

interface FormControl {
  readonly form: HTMLFormElement | null;
}

export function useFormReset(control: RefObject<FormControl | null>, follow: () => void) {
  const followNow = useEffectEvent(follow);
  useEffect(() => {
    const form = control.current?.form;
    const followLater = (event: Event) =>
      setTimeout(() => {
        if (!event.defaultPrevented && control.current) followNow();
      });
    form?.addEventListener("reset", followLater);
    return () => form?.removeEventListener("reset", followLater);
  }, [control]);
}
