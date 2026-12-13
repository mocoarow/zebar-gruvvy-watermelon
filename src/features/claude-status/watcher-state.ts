import { parseSnapshotLine, type WatcherSnapshot } from "./snapshot";

export type WatcherState = {
	snapshot: WatcherSnapshot | undefined;
	failures: number;
};
export type WatcherEvent = { type: "line"; line: string } | { type: "exit" };

export function reduceWatcher(s: WatcherState, e: WatcherEvent): WatcherState {
	if (e.type === "exit") return { snapshot: s.snapshot, failures: s.failures + 1 };
	const snapshot = parseSnapshotLine(e.line);
	if (snapshot === undefined) return s;
	return { snapshot, failures: 0 };
}
