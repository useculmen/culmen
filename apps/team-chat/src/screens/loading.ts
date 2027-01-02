import { toast } from "@culmen/react/toast";
import { useEffect, useEffectEvent } from "react";
import { nothingYet } from "../chat/store.ts";
import { useChat, useChatState } from "../chat/use-chat.ts";
import { focusOn, headingOnScreen } from "../focus.ts";

export function useOlderUntil(place: string, isMissing: boolean, onGone: () => void) {
  const chat = useChat();
  const { hasOlder, status, entries } =
    useChatState(({ messages }) => messages[place]) ?? nothingYet;
  const count = entries.length;
  const lookFurther = useEffectEvent(() => {
    if (hasOlder) return chat.load(place);
    onGone();
    toast.info("That message is not here any more.");
  });
  useEffect(() => {
    if (isMissing && status === "done" && count >= 0) lookFurther();
  }, [isMissing, status, count]);
}

export function useTryAgain(place: string) {
  const chat = useChat();
  return () => {
    focusOn(headingOnScreen());
    chat.load(place);
  };
}
