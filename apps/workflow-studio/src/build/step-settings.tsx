import "@culmen/css/heading.css";
import "@culmen/css/native-select.css";
import "@culmen/css/stack.css";
import "@culmen/css/text-area.css";
import "@culmen/css/text-field.css";
import "@culmen/css/text.css";
import { Heading } from "@culmen/solid/heading";
import { NativeSelect } from "@culmen/solid/native-select";
import { Stack } from "@culmen/solid/stack";
import { Text } from "@culmen/solid/text";
import { TextArea } from "@culmen/solid/text-area";
import { TextField } from "@culmen/solid/text-field";
import { createMemo, createSignal, For, Match, Switch, untrack } from "solid-js";
import { kindOf, type Setting, type Step } from "../studio/steps.ts";

export function StepSettings(props: {
  step: Step;
  showsMissing: boolean;
  onChange: (change: Partial<Step>) => void;
}) {
  const kind = createMemo(() => kindOf(props.step));
  const [typed, setTyped] = createSignal(untrack(() => props.step.label));
  const labelFor = (name: string) => name.trim() || kind().label;
  const name = () => (labelFor(typed()) === props.step.label ? typed() : props.step.label);
  const field = (setting: Setting) => {
    const value = props.step.settings[setting.id] ?? "";
    const isMissing = props.showsMissing && !value.trim();
    return {
      label: setting.label,
      value,
      invalid: isMissing,
      ...(isMissing && { error: setting.missing }),
      onValueChange: (next: string) =>
        props.onChange({ settings: { ...props.step.settings, [setting.id]: next } }),
    };
  };
  return (
    <Stack gap="4">
      <Stack gap="1">
        <Heading level={2} size="md">
          {props.step.label}
        </Heading>
        <Text size="sm" tone="muted">
          {kind().label}
        </Text>
      </Stack>
      <TextField
        label="Name"
        value={name()}
        onValueChange={(next) => {
          setTyped(next);
          props.onChange({ label: labelFor(next) });
        }}
      />
      <For each={kind().settings} keyed={(setting) => setting.id}>
        {(setting) => (
          <Switch fallback={<TextField {...field(setting())} />}>
            <Match when={setting().options}>
              {(options) => (
                <NativeSelect
                  {...field(setting())}
                  placeholder="Choose"
                  items={options().map((option) => ({ value: option, label: option }))}
                />
              )}
            </Match>
            <Match when={setting().long}>
              <TextArea {...field(setting())} grow />
            </Match>
          </Switch>
        )}
      </For>
    </Stack>
  );
}
