import "@culmen/css/model-picker.css";
import "@culmen/css/prompt-editor.css";
import { browserStorage, urlList } from "@culmen/core/url-state";
import { globeIcon } from "@culmen/icons";
import { ModelPicker } from "@culmen/solid/model-picker";
import { PromptEditor } from "@culmen/solid/prompt-editor";
import { toast } from "@culmen/solid/toast";
import { createUrlState } from "@culmen/solid/url-state";
import { createSignal, useContext } from "solid-js";
import { models } from "../models/models.ts";
import {
  isRunning,
  shownVersion,
  turnsOf,
  type Chat,
  type Prompt,
  type PromptFile,
} from "./chat.ts";
import { ChatsContext } from "./store.ts";

const web = { id: "web", label: "Web search", icon: globeIcon, description: "Read pages first" };

const ideas = [
  "Name a feature that exports a project",
  "Write a retry function",
  "Plan a one-day team offsite",
];

const maxFileSize = 10 * 1024 * 1024;

const promptFile = (file: File): PromptFile => {
  const { name, size, type } = file;
  const url = URL.createObjectURL(file);
  const isPicture = type.startsWith("image/");
  return { id: crypto.randomUUID(), name, size, type, url, ...(isPicture && { preview: url }) };
};

export function Composer(props: {
  chat: Chat | undefined;
  onCreate: (id: string) => void;
  fieldRef: (element: HTMLDivElement) => void;
}) {
  const chats = useContext(ChatsContext);
  const [stored, setChosen] = createUrlState("models", urlList, {
    source: browserStorage("ai-chat-settings"),
  });
  const [files, setFiles] = createSignal<readonly PromptFile[]>([]);
  const [tools, setTools] = createSignal<readonly string[]>([]);
  const queue = () => props.chat?.queue ?? [];
  const isAnswering = () => props.chat !== undefined && isRunning(props.chat);
  const chosen = () => {
    const known = stored().filter((value) => models.some((model) => model.value === value));
    return known.length > 0 ? known : [models[0]!.value];
  };
  const takePrompt = (text: string): Prompt => {
    const prompt = {
      text: text.trim() || "Look at these files.",
      files: [...files()],
      models: chosen(),
      useWeb: tools().includes(web.id),
    };
    setFiles([]);
    return prompt;
  };
  const send = (text: string) => {
    const prompt = takePrompt(text);
    if (props.chat) chats.send(props.chat.id, prompt);
    else props.onCreate(chats.create(prompt));
  };
  return (
    <PromptEditor
      ref={props.fieldRef}
      aria-label="Message the chosen models"
      placeholder="Ask anything"
      suggestions={props.chat ? [] : ideas}
      streaming={isAnswering()}
      history={props.chat ? turnsOf(props.chat).map((turn) => [shownVersion(turn).prompt]) : []}
      tools={[web]}
      activeTools={tools()}
      onActiveToolsChange={setTools}
      attachments={files()}
      maxFileSize={maxFileSize}
      onAttach={(added) => setFiles((all) => [...all, ...added.map(promptFile)])}
      onReject={(rejected) =>
        toast.error(`${rejected.map(({ file }) => file.name).join(", ")} is larger than 10 MB`)
      }
      onRemoveAttachment={(id) => setFiles((all) => all.filter((file) => file.id !== id))}
      queue={queue()}
      onQueue={(_, text) =>
        chats.change(props.chat!.id, {
          queue: [...queue(), { id: crypto.randomUUID(), ...takePrompt(text) }],
        })
      }
      onRemoveQueued={(id) =>
        chats.change(props.chat!.id, { queue: queue().filter((prompt) => prompt.id !== id) })
      }
      onSendQueued={isAnswering() ? undefined : (id) => chats.sendQueued(props.chat!.id, id)}
      onSubmit={(_, text) => send(text)}
      onStop={() => props.chat && chats.stop(props.chat.id)}
      end={
        <ModelPicker
          multiple
          aria-label="Models"
          models={models}
          value={chosen()}
          onValueChange={(value, details) => {
            if (value.length === 0) details.cancel();
            else setChosen(value);
          }}
        />
      }
    />
  );
}
