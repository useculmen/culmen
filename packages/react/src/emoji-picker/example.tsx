"use client";

import "@culmen/css/emoji-picker.css";
import "@culmen/css/text.css";
import { useState } from "react";
import { Text } from "../text/index.ts";
import { EmojiPicker } from "./index.ts";

export function Example() {
  const [picked, setPicked] = useState("👍");
  return (
    <>
      <Text>You picked {picked}</Text>
      <EmojiPicker onSelect={(emoji) => setPicked(emoji.character)} />
    </>
  );
}
