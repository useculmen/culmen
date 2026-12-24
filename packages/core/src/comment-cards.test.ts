import { describe, expect, test } from "vitest";
import { stackBeside } from "./comment-cards.ts";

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
