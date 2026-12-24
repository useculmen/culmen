import { expect, test } from "vitest";
import { createCaption } from "./caption.ts";
import { speak } from "./recorded-voice.ts";

const story =
  "The table has three empty rows. I can fill them in from the invoice, or I can leave them for you. " +
  "Two of the dates are in the past! Do you want me to move those to next week? " +
  "Nothing else has changed since yesterday, so the totals still add up. I will wait for your answer.";

const wordsOf = (text: string) => text.split(/\s+/).filter(Boolean).length;

test("gives the words that were played when the service times them", () => {
  const caption = createCaption();
  caption.write("Well, 3 rows.", [
    { text: "Well,", start: 0, end: 400 },
    { text: "3", start: 500, end: 700 },
    { text: "rows.", start: 700, end: 1100 },
  ]);
  caption.play(Array(60).fill(0));
  expect(caption.heard()).toBe("");
  expect(caption.playedFor()).toBe(0);
  caption.play(Array(30).fill(0.2));
  expect(caption.playedFor()).toBe(600);
  expect(caption.heard()).toBe("Well, 3");
  expect(caption.isExact()).toBe(true);
  caption.write(" More.");
  expect(caption.isExact()).toBe(false);
});

test("passes over a timed word that the text does not have", () => {
  const caption = createCaption();
  caption.write("I have three rows.", [
    { text: "I", start: 0, end: 100 },
    { text: "3", start: 100, end: 200 },
    { text: "rows", start: 200, end: 300 },
  ]);
  caption.play(Array(8).fill(0.2));
  expect(caption.heard()).toBe("I");
});

test("counts the sound that came before the text", () => {
  const voice = speak(story, 3);
  const early = createCaption();
  const late = createCaption();
  early.write(story);
  for (const caption of [early, late]) caption.play(voice.levels.slice(0, 200));
  late.write(story);
  expect(late.heard()).toBe(early.heard());
  expect(late.heard()).not.toBe("");
});

test("finds the played words from the pauses in the sound", () => {
  const voice = speak(story, 3);
  const first = createCaption();
  first.write(story);
  first.play(voice.levels);
  first.finish();
  expect(first.heard()).toBe(story);
  const errors = Array.from({ length: 40 }, (_, index) => {
    const frame = Math.round((voice.levels.length * (index + 1)) / 42);
    const caption = createCaption(() => first.pace());
    caption.write(story);
    caption.play(voice.levels.slice(0, frame));
    return Math.abs(wordsOf(caption.heard()) - voice.wordsAt(frame));
  });
  expect(errors.filter((error) => error <= 1).length).toBeGreaterThanOrEqual(38);
});

test("keeps its place in a long speech", () => {
  const long = Array.from({ length: 12 }, () => story).join(" ");
  const voice = speak(long, 5);
  const caption = createCaption();
  caption.write(long);
  for (let frame = 0; frame < voice.levels.length - 400; frame += 50) {
    caption.play(voice.levels.slice(frame, frame + 50));
    const heard = wordsOf(caption.heard());
    expect(Math.abs(heard - voice.wordsAt(frame + 50))).toBeLessThanOrEqual(4);
  }
});

test("counts the words of a language that writes no spaces", () => {
  const caption = createCaption();
  caption.write("表を読みました。次に合計を確認します。");
  caption.play(Array(500).fill(0.2));
  expect(caption.heard()).toBe("表を読みました。次に合計を確認します。");
});
