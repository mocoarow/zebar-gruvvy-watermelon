import {
	parseSnapshotLine,
	toWorkspaceStates,
	type ClaudeState,
} from "./snapshot";

export type WatcherState = {
	states: ReadonlyMap<string, readonly ClaudeState[]>;
	failures: number;
};
export type WatcherEvent = { type: "line"; line: string } | { type: "exit" };

export function reduceWatcher(s: WatcherState, e: WatcherEvent): WatcherState {
	if (e.type === "exit") return { states: s.states, failures: s.failures + 1 };
	const snapshot = parseSnapshotLine(e.line);
	if (snapshot === undefined) return s;
	return { states: toWorkspaceStates(snapshot), failures: 0 };
}
