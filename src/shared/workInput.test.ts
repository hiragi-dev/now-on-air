import { describe, expect, it } from "vitest";
import { isValidDays, isValidTitle } from "./workInput";

describe("isValidDays", () => {
  it.each(["1", "7", "3650"])("%sは入力できる", (input) => {
    expect(isValidDays(input)).toBe(true);
  });

  it.each(["", "0", "-1", "1.5", "七", "3651", "1e20"])("%sは入力できない", (input) => {
    expect(isValidDays(input)).toBe(false);
  });
});

describe("isValidTitle", () => {
  it("空と空白だけは入力できない", () => {
    expect(isValidTitle("とらドラ!")).toBe(true);
    expect(isValidTitle("")).toBe(false);
    expect(isValidTitle(" 　")).toBe(false);
  });
});
