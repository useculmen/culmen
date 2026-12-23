import "@culmen/css/emoji-picker.css";
import { describeEmojiPicker } from "@culmen/conformance/emoji-picker";
import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { EmojiPicker } from "./emoji-picker.tsx";

describeEmojiPicker((props, container) => {
  const dispose = render(() => <EmojiPicker {...props} />, container);
  flush();
  return dispose;
});
