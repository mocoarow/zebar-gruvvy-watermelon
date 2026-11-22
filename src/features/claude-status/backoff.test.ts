import { describe, expect, it } from "vitest";
import { nextDelayMs } from "./backoff";

describe("nextDelayMs", () => {
	it("should_doubleDelay_when_failuresIncrease", () => {
		// given
		const failures = [1, 2, 3];

		// when
		const delays = failures.map(nextDelayMs);

		// then
		expect(delays).toEqual([1000, 2000, 4000]);
	});

	it("should_capDelay_when_failuresAreMany", () => {
		// given
		const failures = 10;

		// when
		const delay = nextDelayMs(failures);

		// then
		expect(delay).toBe(30000);
	});
});
