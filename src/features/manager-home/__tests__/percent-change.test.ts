import { percentChange } from "../percent-change";

describe("weekly sales change", () => {
  it.each([
    ["sales rose", 18452300, 16210000, "▲ 13,8%"],
    ["sales fell", 16210000, 18452300, "▼ 12,2%"],
    ["sales stopped", 0, 16210000, "▼ 100,0%"],
    ["sales did not change", 16210000, 16210000, "0,0%"],
    ["the previous week had no sales", 18452300, 0, "—"],
    ["neither week had sales", 0, 0, "—"],
  ])("shows the change when %s", (_case, current, previous, expected) => {
    expect(percentChange(current, previous)).toBe(expected);
  });
});
