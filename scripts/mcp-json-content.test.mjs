import { test, expect } from "bun:test";
import { toJsonValueInput } from "../src/lib/mcp/reviewsai-tool.ts";

test("MCP responses preserve nested reviews, ranking points and scalar values", () => {
  const payload = {
    reviews: [{ review_id: 42, answered: false, comment: null, reply: "Merci !" }],
    ranking: { average: 2.5, points: [{ rank: 1, coordinates: [45.75, 4.85] }] },
  };
  expect(toJsonValueInput(payload)).toEqual(payload);
});

test("optional object fields are omitted and non-JSON array values become null", () => {
  expect(toJsonValueInput({ optional: undefined, values: [undefined, NaN, Infinity, 0] }))
    .toEqual({ values: [null, null, null, 0] });
});

test("unsupported nested values are rejected instead of being cast to JSON", () => {
  expect(() => toJsonValueInput({ bad: 1n })).toThrow("unsupported JSON value");
  expect(() => toJsonValueInput({ bad: () => undefined })).toThrow("unsupported JSON value");
});

test("JSON object keys cannot change the mapped object's prototype", () => {
  const output = toJsonValueInput(JSON.parse('{"__proto__":{"polluted":true}}'));
  expect(Object.getPrototypeOf(output)).toBe(Object.prototype);
  expect(Object.hasOwn(output, "__proto__")).toBe(true);
  expect(output.polluted).toBeUndefined();
});