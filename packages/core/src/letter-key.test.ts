import { expect, test } from "vitest";
import { letterOf } from "./letter-key.ts";

test.each([
  ["a Russian layout", "\u044f", "KeyZ", "z"],
  ["a Greek layout with Shift", "\u0396", "KeyZ", "z"],
  ["a Hebrew layout", "\u05e9", "KeyA", "a"],
  ["an Arabic layout", "\u0628", "KeyF", "f"],
  ["an Arabic layout, where one key types two letters", "\u0644\u0627", "KeyB", "b"],
  ["a Hindi layout, where the key types a vowel sign", "\u094b", "KeyA", "a"],
  ["a US layout with Shift", "Z", "KeyZ", "z"],
  ["a French layout, whose A is where Q is", "a", "KeyQ", "a"],
  ["a Dvorak layout, whose semicolon is where Z is", ";", "KeyZ", ";"],
  ["a French layout, whose accented letter is on a digit", "\u00e9", "Digit2", "\u00e9"],
  ["a key that types nothing", "Escape", "Escape", "escape"],
])("reads the letter of a shortcut on %s", (_, key, code, letter) => {
  expect(letterOf({ key, code })).toBe(letter);
});
