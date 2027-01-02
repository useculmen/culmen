"use client";

import { promptEditorMessages, type PromptOption, type PromptValue } from "@culmen/core";
import {
  describePromptToken,
  hasPromptList,
  promptEntryKey,
  promptListName,
  promptTriggers,
  type PromptListEntry,
  type PromptOptionSource,
  type PromptTemplateSource,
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
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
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
  hasCompletions: boolean;
  submitShortcut: "enter" | "mod+enter";
}

function Text({ editor, attributes, hasCompletions, submitShortcut }: TextProps) {
  const description = useId();
  const completion = useEditorState(editor, (state) => state.completion);
  const describedBy = [attributes["aria-describedby"], completion && description]
    .filter(Boolean)
    .join(" ");
  return (
    <>
      <TokenInputEditor
        {...(hasCompletions ? { writingsuggestions: "false" } : {})}
        enterKeyHint={submitShortcut === "enter" ? "send" : "enter"}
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
  templates: PromptTemplateSource | undefined;
  hasEmoji: boolean;
}

function Option({ option, isEmoji }: { option: PromptOption; isEmoji: boolean }) {
  const { value, label, description } = option;
  return (
    <TriggerMenuItem className="culmen-prompt-editor__option" value={value} label={label}>
      {isEmoji && (
        <span className="culmen-prompt-editor__option-emoji" aria-hidden="true">
          {value}
        </span>
      )}
      <span className="culmen-prompt-editor__option-label">{label}</span>
      {description && (
        <span className="culmen-prompt-editor__option-description">{description}</span>
      )}
    </TriggerMenuItem>
  );
}

function Options({ editor, mentions, commands, templates, hasEmoji }: OptionsProps) {
  const { t } = useMessages(promptEditorMessages);
  const [trigger, setTrigger] = useState<string | null>(null);
  const { entries, isLoading } = useEditorState(editor, (state) => state.list);
  const speaker = useSpeaker<HTMLDivElement>(() => ({ level: "quiet" }));
  const triggers = useMemo(
    () =>
      promptTriggers({
        mentions,
        commands,
        templates,
        offers: editor.list.offers,
        loadEmoji: hasEmoji ? editor.loadEmoji : undefined,
      }),
    [editor, mentions, commands, templates, hasEmoji],
  );
  const hasList = hasPromptList(trigger, { mentions, commands, templates });
  return (
    <TriggerMenu
      controller={editor.menu}
      triggers={triggers}
      pendingAnnouncement={t("promptEditor.loading")}
      {...(isLoading ? { status: "loading" } : {})}
      onQueryChange={editor.list.follow}
      onOpenChange={(open, details) => {
        editor.list.onOpenChange(open, details);
        if (open && !details.canceled) setTrigger(details.trigger);
      }}
      onSelect={editor.list.select}
    >
      <TriggerMenuContent className="culmen-prompt-editor__menu" side="top">
        <TriggerMenuList aria-label={t(promptListName(trigger, commands !== undefined))}>
          {(state) =>
            (hasList ? entries : (state.items as PromptListEntry[])).map((entry) =>
              "type" in entry ? (
                <TriggerMenuGroup
                  key={promptEntryKey(entry)}
                  className="culmen-prompt-editor__option-group"
                >
                  <TriggerMenuGroupLabel className="culmen-prompt-editor__option-group-label">
                    {entry.label}
                  </TriggerMenuGroupLabel>
                  {entry.items.map((option) => (
                    <Option key={option.value} option={option} isEmoji={false} />
                  ))}
                </TriggerMenuGroup>
              ) : (
                <Option key={promptEntryKey(entry)} option={entry} isEmoji={trigger === ":"} />
              ),
            )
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
  submitShortcut: "enter" | "mod+enter";
  attributes: FieldAttributes;
  hasCompletions: boolean;
}

export function Field({
  editor,
  value,
  defaultValue,
  disabled,
  submitShortcut,
  attributes,
  hasCompletions,
  mentions,
  commands,
  templates,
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
      submitShortcut={submitShortcut}
      getTokenDescription={(token) => describePromptToken(token, t)}
      onValueChange={editor.session.onChange}
      onSubmit={(_value, { event }) => editor.session.onEnter(event)}
    >
      <SteadyText
        editor={editor}
        attributes={attributes}
        hasCompletions={hasCompletions}
        submitShortcut={submitShortcut}
      />
      <SteadyOptions
        editor={editor}
        mentions={mentions}
        commands={commands}
        templates={templates}
        hasEmoji={hasEmoji}
      />
    </TokenInput>
  );
}
