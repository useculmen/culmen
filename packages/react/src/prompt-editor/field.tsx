"use client";

import { promptEditorMessages, type PromptOption, type PromptValue } from "@culmen/core";
import {
  describePromptToken,
  promptListNames,
  promptTriggers,
  type PromptOptionSource,
} from "@culmen/core/engines/prompt";
import {
  TokenInput,
  TokenInputEditor,
  type TokenInputProps,
  type TokenInputValue,
} from "@ui-sdk/react/token-input";
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuItem,
  TriggerMenuList,
  TriggerMenuStatus,
} from "@ui-sdk/react/trigger-menu";
import {
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useState,
  type ComponentProps,
  type ComponentPropsWithRef,
} from "react";
import { useMessages } from "../locale/locale.tsx";
import { useSpeaker } from "../speak.ts";
import { useEditorState, type PromptEditorCore } from "./editor.ts";
import { sameProps } from "../use-kept.ts";

const statusDelay = 350;

type FieldAttributes = Omit<ComponentPropsWithRef<"div">, "children"> & {
  placeholder?: string | undefined;
};

interface PartProps {
  editor: PromptEditorCore;
}

interface TextProps extends PartProps {
  attributes: FieldAttributes;
}

function Text({ editor, attributes }: TextProps) {
  const description = useId();
  const completion = useEditorState(editor, (state) => state.completion);
  const describedBy = [attributes["aria-describedby"], completion && description]
    .filter(Boolean)
    .join(" ");
  return (
    <>
      <TokenInputEditor
        {...(attributes as ComponentProps<typeof TokenInputEditor>)}
        className="culmen-prompt-editor__field"
        aria-describedby={describedBy || undefined}
      />
      {completion && (
        <span id={description} hidden>
          {editor.session.completionLabel(completion)}
        </span>
      )}
    </>
  );
}

interface OptionsProps extends PartProps {
  mentions: PromptOptionSource | undefined;
  commands: PromptOptionSource | undefined;
  hasEmoji: boolean;
}

function Options({ editor, mentions, commands, hasEmoji }: OptionsProps) {
  const { t } = useMessages(promptEditorMessages);
  const [trigger, setTrigger] = useState<string | null>(null);
  const speaker = useSpeaker<HTMLDivElement>(() => ({ level: "quiet" }));
  const triggers = useMemo(
    () =>
      promptTriggers({ mentions, commands, loadEmoji: hasEmoji ? editor.loadEmoji : undefined }),
    [editor, mentions, commands, hasEmoji],
  );
  return (
    <TriggerMenu
      controller={editor.menu}
      triggers={triggers}
      pendingAnnouncement={t("promptEditor.loading")}
      onOpenChange={(open, details) => {
        if (open) setTrigger(details.trigger);
      }}
    >
      <TriggerMenuContent className="culmen-prompt-editor__menu" side="top">
        <TriggerMenuList aria-label={t(promptListNames[trigger ?? "@"] ?? "promptEditor.mentions")}>
          {(state) =>
            (state.items as PromptOption[]).map(({ value, label, description }) => (
              <TriggerMenuItem
                key={value}
                className="culmen-prompt-editor__option"
                value={value}
                label={label}
              >
                {trigger === ":" && (
                  <span className="culmen-prompt-editor__option-emoji" aria-hidden="true">
                    {value}
                  </span>
                )}
                <span className="culmen-prompt-editor__option-label">{label}</span>
                {description && (
                  <span className="culmen-prompt-editor__option-detail">{description}</span>
                )}
              </TriggerMenuItem>
            ))
          }
        </TriggerMenuList>
      </TriggerMenuContent>
      <TriggerMenuStatus className="culmen-prompt-editor__status" ref={speaker}>
        {({ loading, open, count }) => (
          <Status editor={editor} loading={loading} open={open} count={count} />
        )}
      </TriggerMenuStatus>
    </TriggerMenu>
  );
}

interface StatusProps extends PartProps {
  loading: boolean;
  open: boolean;
  count: number;
}

function Status({ editor, loading, open, count }: StatusProps) {
  const { t } = useMessages(promptEditorMessages);
  const spoken = useEditorState(editor, (state) => state.spoken);
  const text = loading
    ? t("promptEditor.loading")
    : open
      ? t("promptEditor.options", { count })
      : spoken;
  const [settled, setSettled] = useState("");
  if (text === "" && settled !== "") setSettled("");
  useEffect(() => {
    if (text === "") return undefined;
    const timer = setTimeout(() => setSettled(text), statusDelay);
    return () => clearTimeout(timer);
  }, [text]);
  return text === "" ? "" : settled;
}

const SteadyText = memo(Text, sameProps);
const SteadyOptions = memo(Options, sameProps);

export interface FieldProps extends OptionsProps {
  value: PromptValue | undefined;
  defaultValue: PromptValue;
  disabled: boolean;
  attributes: FieldAttributes;
}

export function Field({
  editor,
  value,
  defaultValue,
  disabled,
  attributes,
  mentions,
  commands,
  hasEmoji,
}: FieldProps) {
  const { t } = useMessages(promptEditorMessages);
  const held = useEditorState(editor, (state) => (state.isHeld ? state.draft : undefined));
  const given = value ?? held;
  useLayoutEffect(() => editor.follow(given, disabled), [editor, given, disabled]);
  const shown: Pick<TokenInputProps, "value" | "defaultValue"> = given
    ? { value: given as TokenInputValue }
    : { defaultValue: defaultValue as TokenInputValue };
  return (
    <TokenInput
      {...shown}
      controller={editor.controller}
      disabled={disabled}
      submitShortcut="enter"
      getTokenDescription={(token) => describePromptToken(token, t)}
      onValueChange={editor.session.onChange}
      onSubmit={(_value, { event }) => editor.session.onEnter(event)}
    >
      <SteadyText editor={editor} attributes={attributes} />
      <SteadyOptions editor={editor} mentions={mentions} commands={commands} hasEmoji={hasEmoji} />
    </TokenInput>
  );
}
