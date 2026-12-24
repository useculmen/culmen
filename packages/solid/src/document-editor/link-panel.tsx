import { createEffect, createSignal, Show } from "solid-js";
import { documentEditorMessages } from "@culmen/core";
import { createPopoverController } from "@ui-sdk/solid/popover";
import { Button } from "../button/button.tsx";
import { useMessages } from "../locale/locale.tsx";
import { Popover } from "../popover/popover.tsx";
import { TextField } from "../text-field/text-field.tsx";

export interface LinkPanelProps {
  anchor: HTMLElement;
  open: boolean;
  href: string | null;
  finalFocus: () => HTMLElement | null;
  onApply: (href: string | null, event: Event) => boolean;
  onClose: () => void;
}

function LinkForm(props: LinkPanelProps) {
  const { t } = useMessages(documentEditorMessages);
  const [address, setAddress] = createSignal(() => props.href ?? "");
  const [isRefused, setRefused] = createSignal(false);
  const apply = (href: string | null, event: Event) => {
    if (props.onApply(href, event)) props.onClose();
    else setRefused(true);
  };
  return (
    <form
      class="culmen-document-editor__link"
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        apply(address().trim(), event);
      }}
    >
      <TextField
        label={t("documentEditor.address")}
        type="text"
        inputmode="url"
        autocomplete="off"
        autocapitalize="off"
        spellcheck={false}
        placeholder="https://"
        value={address()}
        invalid={isRefused()}
        error={isRefused() ? t("documentEditor.badAddress") : undefined}
        onValueChange={(value) => {
          setAddress(value);
          setRefused(false);
        }}
      />
      <div class="culmen-document-editor__link-actions">
        <Show when={props.href !== null}>
          <Button size="sm" variant="ghost" onClick={(event) => apply(null, event)}>
            {t("documentEditor.removeLink")}
          </Button>
        </Show>
        <Button size="sm" type="submit">
          {t("documentEditor.applyLink")}
        </Button>
      </div>
    </form>
  );
}

export function LinkPanel(props: LinkPanelProps) {
  const { t } = useMessages(documentEditorMessages);
  const controller = createPopoverController();
  createEffect(
    () => props.open,
    (open) => {
      if (open) void controller.open();
      else controller.close();
    },
  );
  return (
    <Popover.Root controller={controller} onOpenChange={(open) => !open && props.onClose()}>
      <Popover.Content
        anchor={props.anchor}
        align="start"
        aria-label={t("documentEditor.link")}
        initialFocus="input"
        finalFocus={props.finalFocus}
      >
        <LinkForm {...props} />
      </Popover.Content>
    </Popover.Root>
  );
}
