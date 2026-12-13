import { describe, expect, it } from "vitest";
import type { WatcherSnapshot } from "./snapshot";
import { reduceWatcher, type WatcherState } from "./watcher-state";

const BOOT_TIME = "2026-11-22T09:00:00+09:00";

const validLine = JSON.stringify({
	bootTime: BOOT_TIME,
	files: [
		{
			name: "a.json",
			mtime: "2026-11-22T10:00:00+09:00",
			content: JSON.stringify({
				workspace: "2",
				state: "running",
				started_at: "2026-11-22T10:00:00+09:00",
			}),
		},
	],
});

const previousSnapshot: WatcherSnapshot = { bootTime: BOOT_TIME, files: [] };

describe("reduceWatcher", () => {
	it("should_resetFailures_when_validLineArrives", () => {
		// given
		const s: WatcherState = { snapshot: previousSnapshot, failures: 3 };

		// when
		const next = reduceWatcher(s, { type: "line", line: validLine });

		// then
		expect(next.failures).toBe(0);
	});

	it("should_updateSnapshot_when_validLineArrives", () => {
		// given
		const s: WatcherState = { snapshot: previousSnapshot, failures: 3 };

		// when
		const next = reduceWatcher(s, { type: "line", line: validLine });

		// then
		expect(next.snapshot).toEqual(JSON.parse(validLine));
	});

	it("should_keepSnapshot_when_exitOccurs", () => {
		// given
		const s: WatcherState = { snapshot: previousSnapshot, failures: 2 };

		// when
		const next = reduceWatcher(s, { type: "exit" });

		// then
		expect(next.snapshot).toBe(previousSnapshot);
	});

	it("should_incrementFailures_when_exitOccurs", () => {
		// given
		const s: WatcherState = { snapshot: previousSnapshot, failures: 2 };

		// when
		const next = reduceWatcher(s, { type: "exit" });

		// then
		expect(next.failures).toBe(3);
	});

	it("should_ignoreLine_when_lineIsInvalid", () => {
		// given
		const s: WatcherState = { snapshot: previousSnapshot, failures: 2 };

		// when
		const next = reduceWatcher(s, { type: "line", line: "not json" });

		// then
		expect(next).toBe(s);
	});
});
