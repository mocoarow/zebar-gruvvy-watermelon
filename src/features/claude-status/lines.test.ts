import { describe, expect, it } from "vitest";
import { splitLines } from "./lines";

describe("splitLines", () => {
	it("should_returnCompleteLines_when_chunkContainsNewlines", () => {
		// given
		const rest = "";

		// when
		const result = splitLines(rest, "a\nb");

		// then
		expect(result).toEqual({ lines: ["a"], rest: "b" });
	});

	it("should_joinWithRest_when_lineSpansChunks", () => {
		// given
		const rest = '{"bo';

		// when
		const result = splitLines(rest, 'ot":1}\n');

		// then
		expect(result).toEqual({ lines: ['{"boot":1}'], rest: "" });
	});

	it("should_stripCarriageReturn_when_lineEndsWithCRLF", () => {
		// given
		const rest = "";

		// when
		const result = splitLines(rest, "a\r\nb\r\n");

		// then
		expect(result).toEqual({ lines: ["a", "b"], rest: "" });
	});
});
