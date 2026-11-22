import { describe, expect, it } from "vitest";
import {
	parseSnapshotLine,
	toWorkspaceStates,
	type WatcherSnapshot,
} from "./snapshot";

const BOOT_TIME = "2026-11-22T09:00:00+09:00";
const AFTER_BOOT = "2026-11-22T10:00:00+09:00";
const BEFORE_BOOT = "2026-11-21T10:00:00+09:00";

const statusContent = (fields: Record<string, unknown>): string =>
	JSON.stringify({
		workspace: "1",
		state: "running",
		started_at: "2026-11-22T21:20:26.000000001+09:00",
		pid: 100,
		boot_id: "boot",
		distro: "Ubuntu_2",
		...fields,
	});

const file = (
	name: string,
	fields: Record<string, unknown> = {},
	mtime: string = AFTER_BOOT,
) => ({ name, mtime, content: statusContent(fields) });

const snapshot = (files: WatcherSnapshot["files"]): WatcherSnapshot => ({
	bootTime: BOOT_TIME,
	files,
});

describe("toWorkspaceStates", () => {
	it("should_groupStatesByWorkspace_when_filesAreValid", () => {
		// given
		const s = snapshot([
			file("a.json", { workspace: "2", state: "running", started_at: "2026-11-22T10:00:00+09:00" }),
			file("b.json", { workspace: "2", state: "running", started_at: "2026-11-22T10:01:00+09:00" }),
			file("c.json", { workspace: "2", state: "stopped", started_at: "2026-11-22T10:02:00+09:00" }),
			file("d.json", { workspace: "3", state: "stopped", started_at: "2026-11-22T10:03:00+09:00" }),
		]);

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result).toEqual(
			new Map([
				["2", ["running", "running", "stopped"]],
				["3", ["stopped"]],
			]),
		);
	});

	it("should_orderByStartedAt_when_sameWorkspace", () => {
		// given
		const s = snapshot([
			file("a.json", { state: "stopped", started_at: "2026-11-22T10:00:00.002+09:00" }),
			file("b.json", { state: "running", started_at: "2026-11-22T10:00:00.001+09:00" }),
		]);

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result.get("1")).toEqual(["running", "stopped"]);
	});

	it("should_orderByInstant_when_offsetsDiffer", () => {
		// given
		const s = snapshot([
			file("a.json", { state: "stopped", started_at: "2026-11-22T10:00:00.123456789+09:00" }),
			file("b.json", { state: "running", started_at: "2026-11-22T00:30:00Z" }),
		]);

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result.get("1")).toEqual(["running", "stopped"]);
	});

	it("should_orderByFileName_when_startedAtIsEqual", () => {
		// given
		const sameTime = "2026-11-22T10:00:00+09:00";
		const s = snapshot([
			file("b.json", { state: "stopped", started_at: sameTime }),
			file("a.json", { state: "running", started_at: sameTime }),
		]);

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result.get("1")).toEqual(["running", "stopped"]);
	});

	it("should_notMutateSnapshot_when_ordering", () => {
		// given
		const s = snapshot([
			file("b.json", { started_at: "2026-11-22T10:01:00+09:00" }),
			file("a.json", { started_at: "2026-11-22T10:00:00+09:00" }),
		]);
		const names = s.files.map((f) => f.name);

		// when
		toWorkspaceStates(s);

		// then
		expect(s.files.map((f) => f.name)).toEqual(names);
	});

	it("should_skipFile_when_contentIsNotJSON", () => {
		// given
		const s = snapshot([{ name: "a.json", mtime: AFTER_BOOT, content: "{not json" }]);

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result.size).toBe(0);
	});

	it("should_skipFile_when_stateIsUnknown", () => {
		// given
		const s = snapshot([file("a.json", { state: "paused" })]);

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result.size).toBe(0);
	});

	it("should_skipFile_when_workspaceIsNull", () => {
		// given
		const s = snapshot([file("a.json", { workspace: null })]);

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result.size).toBe(0);
	});

	it("should_skipFile_when_mtimeIsBeforeBootTime", () => {
		// given
		const s = snapshot([file("a.json", {}, BEFORE_BOOT)]);

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result.size).toBe(0);
	});

	it("should_skipFile_when_mtimeIsNotADate", () => {
		// given
		const s = snapshot([file("a.json", {}, "garbage")]);

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result.size).toBe(0);
	});

	it("should_keepFile_when_mtimeEqualsBootTime", () => {
		// given
		const s = snapshot([file("a.json", {}, BOOT_TIME)]);

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result.get("1")).toEqual(["running"]);
	});

	it("should_skipFile_when_startedAtIsNotADate", () => {
		// given
		const s = snapshot([file("a.json", { started_at: "yesterday" })]);

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result.size).toBe(0);
	});

	it("should_returnEmptyMap_when_bootTimeIsNotADate", () => {
		// given
		const s: WatcherSnapshot = { bootTime: "garbage", files: [file("a.json")] };

		// when
		const result = toWorkspaceStates(s);

		// then
		expect(result.size).toBe(0);
	});
});

describe("parseSnapshotLine", () => {
	it("should_returnSnapshot_when_lineIsSnapshot", () => {
		// given
		const s = snapshot([file("a.json")]);

		// when
		const result = parseSnapshotLine(JSON.stringify(s));

		// then
		expect(result).toEqual(s);
	});

	it("should_returnUndefined_when_lineIsNotSnapshot", () => {
		// given
		const line = JSON.stringify({ bootTime: 1, files: "x" });

		// when
		const result = parseSnapshotLine(line);

		// then
		expect(result).toBeUndefined();
	});

	it("should_returnUndefined_when_lineIsNotJSON", () => {
		// given
		const line = "not json";

		// when
		const result = parseSnapshotLine(line);

		// then
		expect(result).toBeUndefined();
	});
});
