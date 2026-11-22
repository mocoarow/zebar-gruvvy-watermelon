import { describe, expect, it } from "vitest";
import { parseSnapshotLine, toWorkspaceStates } from "./snapshot";

// Captured from scripts/watch.ps1 (Windows PowerShell 5.1) with one status file.
const REAL_LINE =
	'{"bootTime":"2026-10-17T15:06:40.9853760Z","files":[{"content":"{\\"workspace\\":\\"作業\\",\\"state\\":\\"running\\",\\"started_at\\":\\"2026-11-22T21:20:26.988777051+09:00\\",\\"pid\\":478473,\\"boot_id\\":\\"x\\",\\"distro\\":\\"Ubuntu_2\\"}","name":"a.json","mtime":"2026-11-22T12:41:14.5886390Z"}]}';

describe("real watcher output", () => {
	it("should_parseRealWatcherOutput_when_singleFile", () => {
		// given
		const line = REAL_LINE;

		// when
		const snapshot = parseSnapshotLine(line);
		const states = snapshot && toWorkspaceStates(snapshot);

		// then
		expect(states).toEqual(new Map([["作業", ["running"]]]));
	});
});
