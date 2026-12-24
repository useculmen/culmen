import { describe, expect, test } from "vitest";
import {
  emptyReply,
  failReply,
  isReplyWaiting,
  sendReply,
  settleReplies,
  stackBeside,
} from "./comments.ts";

const comment = (id: string, body: string, saving = false) => ({ id, body, saving });
const draft = (...value: string[]) => ({ ...emptyReply, value });
const card = (place: number, height = 100) => ({ place, height });

describe("stackBeside", () => {
  test("keeps each card at its place when there is room", () => {
    expect(stackBeside([card(0), card(150), card(400)], -1, 10)).toEqual([0, 150, 400]);
  });

  test("pushes cards that would overlap down", () => {
    expect(stackBeside([card(0), card(20), card(30)], -1, 10)).toEqual([0, 110, 220]);
  });

  test("puts the current card at its place and moves the others away", () => {
    expect(stackBeside([card(0), card(200), card(220)], 2, 10)).toEqual([0, 110, 220]);
    expect(stackBeside([card(100), card(220), card(230)], 1, 10)).toEqual([100, 220, 330]);
  });

  test("moves the current card only when the cards before it have no room", () => {
    expect(stackBeside([card(0), card(20), card(500)], 1, 10)).toEqual([0, 110, 500]);
  });

  test("starts above the top when the content has scrolled", () => {
    expect(stackBeside([card(-300), card(-280), card(40)], -1, 10, -300)).toEqual([-300, -190, 40]);
  });

  test("takes no cards", () => {
    expect(stackBeside([], -1, 10)).toEqual([]);
  });
});

describe("settleReplies", () => {
  const sent = sendReply(draft("Yes"), [comment("a", "Yes")]);

  test("keeps the text until its comment is there", () => {
    expect(isReplyWaiting(sent)).toBe(true);
    expect(settleReplies(sent, [comment("a", "Yes")])).toBe(sent);
    expect(settleReplies(sent, [comment("a", "Yes"), comment("b", "Yes")])).toEqual(emptyReply);
  });

  test("gives the text back when the comment could not be saved", () => {
    const shown = settleReplies(sent, [comment("b", "Yes", true)]);
    expect(shown.value).toEqual([]);
    expect(settleReplies(shown, [])).toEqual({ value: ["Yes"], sent: [], hasFailed: true });
    expect(settleReplies({ ...shown, value: ["And"] }, []).value).toEqual(["Yes", "\n\n", "And"]);
    expect(settleReplies(shown, [comment("b", "Yes")])).toEqual(emptyReply);
  });

  test("keeps text typed after sending", () => {
    const typing = { ...sent, value: ["Yes, and"] };
    expect(settleReplies(typing, [comment("b", "Yes")])).toEqual(draft("Yes, and"));
  });

  test("takes the person's own new comment when the app changed its text", () => {
    const changed = { ...comment("b", "Yes."), mine: true };
    expect(settleReplies(sent, [comment("a", "Yes"), changed])).toEqual(emptyReply);
    expect(settleReplies(sent, [comment("b", "Yes.")])).toBe(sent);
    const shown = settleReplies(sent, [{ ...changed, saving: true }]);
    expect(settleReplies(shown, [comment("b", "Yes!")])).toEqual(emptyReply);
  });

  test("gives the text back when the app says that it was not saved", () => {
    const [reply] = sent.sent;
    expect(failReply(sent, reply!)).toEqual({ value: ["Yes"], sent: [], hasFailed: true });
    const settled = settleReplies(sent, [comment("b", "Yes")]);
    expect(failReply(settled, reply!)).toBe(settled);
  });

  test("matches two replies with the same words to two comments", () => {
    const twice = sendReply(sent, [comment("a", "Yes")]);
    expect(settleReplies(twice, [comment("b", "Yes")]).sent).toHaveLength(1);
    expect(settleReplies(twice, [comment("b", "Yes"), comment("c", "Yes")]).sent).toEqual([]);
  });
});
