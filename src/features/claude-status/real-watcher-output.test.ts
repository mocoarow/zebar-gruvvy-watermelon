import { describe, expect, it } from "vitest";
import { parseSnapshotLine, toWorkspaceStates } from "./snapshot";

// Captured from scripts/watch.ps1 (Windows PowerShell 5.1) with one status file.
const REAL_LINE =
	'{"bootTime":"2026-10-17T15:06:40.9853760Z","files":[{"content":"{\\"workspace\\":\\"作業\\",\\"state\\":\\"running\\",\\"started_at\\":\\"2026-11-22T21:20:26.988777051+09:00\\",\\"pid\\":478473,\\"boot_id\\":\\"x\\",\\"distro\\":\\"Ubuntu_2\\"}","name":"a.json","mtime":"2026-11-22T12:41:14.5886390Z"}]}';

// Newer shape (window_handle, pidExists, distros, running), captured from scripts/watch.ps1 (Windows PowerShell 5.1).
const REAL_LINE_WITH_DISTROS =
	'{"distros":{"Ubuntu_2":"931707ec-15e7-4ca4-88ec-3d8f6a01458d"},"bootTime":"2026-10-17T15:06:40.9853760Z","running":["Ubuntu_2"],"files":[{"content":"{\\"workspace\\":\\"3\\",\\"window_handle\\":131074,\\"state\\":\\"running\\",\\"started_at\\":\\"2026-12-13T05:00:00Z\\",\\"pid\\":232777,\\"boot_id\\":\\"931707ec-15e7-4ca4-88ec-3d8f6a01458d\\",\\"distro\\":\\"Ubuntu_2\\"}","name":"11111111-2222-3333-4444-555555555555.json","pidExists":true,"mtime":"2026-12-13T05:55:53.2352398Z"}]}';

describe("real watcher output", () => {
	it("should_parseRealWatcherOutput_when_singleFile", () => {
		// given
		const line = REAL_LINE;

		// when
		const snapshot = parseSnapshotLine(line);
		const states = snapshot && toWorkspaceStates(snapshot, () => undefined);

		// then
		expect(states).toEqual(new Map([["作業", ["running"]]]));
	});

	it("should_keepRunning_when_parsingNewShape", () => {
		// given
		const line = REAL_LINE_WITH_DISTROS;

		// when
		const snapshot = parseSnapshotLine(line);

		// then
		expect(snapshot?.running).toEqual(["Ubuntu_2"]);
	});

	it("should_keepDistros_when_parsingNewShape", () => {
		// given
		const line = REAL_LINE_WITH_DISTROS;

		// when
		const snapshot = parseSnapshotLine(line);

		// then
		expect(snapshot?.distros).toEqual({
			Ubuntu_2: "931707ec-15e7-4ca4-88ec-3d8f6a01458d",
		});
	});

	it("should_keepPidExists_when_parsingNewShape", () => {
		// given
		const line = REAL_LINE_WITH_DISTROS;

		// when
		const snapshot = parseSnapshotLine(line);

		// then
		expect(snapshot?.files[0]?.pidExists).toBe(true);
	});

	it("should_placeByWindowHandle_when_parsingNewShape", () => {
		// given
		const snapshot = parseSnapshotLine(REAL_LINE_WITH_DISTROS);

		// when
		const states =
			snapshot &&
			toWorkspaceStates(snapshot, (handle) => (handle === 131074 ? "5" : undefined));

		// then
		expect(states).toEqual(new Map([["5", ["running"]]]));
	});
});
