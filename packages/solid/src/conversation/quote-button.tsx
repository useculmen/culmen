import { createEffect, createSignal, onSettled } from "solid-js";
import { conversationMessages, type ChangeDetails } from "@culmen/core";
import { watchQuotes, type QuoteWatch } from "@culmen/core/engines/quote";
import { quoteIcon } from "@culmen/icons";
import { Button } from "../button/button.tsx";
import { changeFrom } from "../change.ts";
import { useMessages } from "../locale/locale.tsx";

export interface QuoteButtonProps {
  log: HTMLElement;
  label: string | undefined;
  onQuote: (text: string, details: ChangeDetails) => void;
}

export function QuoteButton(props: QuoteButtonProps) {
  const { t } = useMessages(conversationMessages);
  const [shown, setShown] = createSignal(false);
  let button!: HTMLButtonElement;
  let watch: QuoteWatch | undefined;
  onSettled(() => {
    watch = watchQuotes({
      log: props.log,
      origin: button.parentElement!,
      control: () => button,
      onShow: setShown,
    });
    return watch.stop;
  });
  createEffect(shown, (isShown) => {
    if (isShown) watch?.place();
  });
  const quote = (event: MouseEvent) => {
    const text = watch?.read();
    if (text === undefined) return;
    const details = changeFrom("quote-press", event);
    props.onQuote(text, details);
    if (!details.canceled) watch?.finish();
  };
  return (
    <Button
      ref={button}
      class="culmen-conversation__quote"
      variant="outline"
      size="sm"
      startIcon={quoteIcon}
      hidden={!shown()}
      onMouseDown={(event) => event.preventDefault()}
      onClick={quote}
    >
      {props.label ?? t("conversation.quote")}
    </Button>
  );
}
