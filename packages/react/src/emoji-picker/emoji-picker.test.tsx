import "@culmen/css/emoji-picker.css";
import { describeEmojiPicker } from "@culmen/conformance/emoji-picker";
import { mount } from "../story-support/mount.tsx";
import { EmojiPicker } from "./emoji-picker.tsx";

describeEmojiPicker(({ class: className, ...props }, container) =>
  mount(<EmojiPicker {...props} className={className} />, container),
);
