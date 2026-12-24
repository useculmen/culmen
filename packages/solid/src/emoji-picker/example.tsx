import "@culmen/css/emoji-picker.css";
import "@culmen/css/text.css";
import { createSignal } from "solid-js";
import { Text } from "../text/text.tsx";
import { EmojiPicker } from "./emoji-picker.tsx";

export function Example() {
  const [picked, setPicked] = createSignal("👍");
  return (
    <>
      <Text>You picked {picked()}</Text>
      <EmojiPicker onSelect={(emoji) => setPicked(emoji.character)} />
    </>
  );
}
