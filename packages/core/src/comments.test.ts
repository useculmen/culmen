import { describe, expect, test, vi } from "vitest";
import {
  createReplyDrafts,
  emptyReply,
  failReply,
  isReplyWaiting,
  sendReply,
  settleReplies,
} from "./comments.ts";

const comment = (id: string, body: string, saving = false) => ({ id, body, saving });
const draft = (...value: string[]) => ({ ...emptyReply, value });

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

const thread = (...comments: ReturnType<typeof comment>[]) => ({
  id: "a",
  comments: comments.map((one) => ({ ...one, author: "Maya" })),
});

const startDrafts = () => {
  const onFail = vi.fn();
  const heard = vi.fn();
  const drafts = createReplyDrafts(onFail);
  drafts.settle([thread(comment("1", "First"))]);
  drafts.write("a", ["Yes"]);
  drafts.subscribe(heard);
  return { drafts, onFail, heard };
};

describe("createReplyDrafts", () => {
  test("sends a reply once, and clears it when its comment is there", () => {
    const { drafts } = startDrafts();
    const save = vi.fn();
    expect(drafts.send("a", save)).toBe(true);
    expect(drafts.send("a", save)).toBe(false);
    expect(save).toHaveBeenCalledOnce();
    drafts.settle([thread(comment("1", "First"), comment("2", "Yes"))]);
    expect(drafts.get("a")).toEqual(emptyReply);
  });

  test("tells no listener when nothing changed", () => {
    const { drafts, heard } = startDrafts();
    drafts.settle([thread(comment("1", "First"), comment("2", "Other"))]);
    expect(heard).not.toHaveBeenCalled();
    expect(drafts.get("b")).toBe(drafts.get("c"));
  });

  test("keeps the text when the app refuses it", () => {
    const { drafts, heard } = startDrafts();
    expect(drafts.send("a", () => false)).toBe(false);
    expect(drafts.get("a")).toEqual(draft("Yes"));
    expect(heard).not.toHaveBeenCalled();
  });

  test("takes a comment that the app shows before it returns", () => {
    const { drafts } = startDrafts();
    drafts.send("a", () => drafts.settle([thread(comment("1", "First"), comment("2", "Yes"))]));
    expect(drafts.get("a")).toEqual(emptyReply);
  });

  test("reports each time that a reply could not be saved", async () => {
    const { drafts, onFail } = startDrafts();
    drafts.send("a", () => Promise.reject(new Error("Offline")));
    await vi.waitFor(() => expect(onFail).toHaveBeenCalledExactlyOnceWith("a"));
    expect(drafts.get("a")).toEqual({ value: ["Yes"], sent: [], hasFailed: true });
    drafts.send("a", () => Promise.reject(new Error("Offline")));
    expect(drafts.get("a").hasFailed).toBeUndefined();
    await vi.waitFor(() => expect(onFail).toHaveBeenCalledTimes(2));
    drafts.discard("a");
    expect(drafts.get("a")).toBe(emptyReply);
  });
});
