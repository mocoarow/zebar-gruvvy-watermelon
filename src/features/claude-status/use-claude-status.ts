import { createSignal, onCleanup, type Accessor } from "solid-js";
import * as zebar from "zebar";
import { nextDelayMs } from "./backoff";
import { splitLines } from "./lines";
import type { WatcherSnapshot } from "./snapshot";
import { WATCHER_ARGS, WATCHER_PROGRAM } from "./watcher-command";
import { reduceWatcher, type WatcherEvent, type WatcherState } from "./watcher-state";

type Snapshot = WatcherSnapshot | undefined;

export function useClaudeStatus(): Accessor<Snapshot> {
	let state: WatcherState = { snapshot: undefined, failures: 0 };
	let rest = "";
	let disposed = false;
	let watcher: Awaited<ReturnType<typeof zebar.shellSpawn>> | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const [snapshot, setSnapshot] = createSignal<Snapshot>(state.snapshot);

	const dispatch = (event: WatcherEvent) => {
		const next = reduceWatcher(state, event);
		const changed = next.snapshot !== state.snapshot;
		state = next;
		if (changed) setSnapshot(() => next.snapshot);
	};

	const onChunk = (chunk: string) => {
		const result = splitLines(rest, `${chunk}\n`);
		rest = result.rest;
		for (const line of result.lines) dispatch({ type: "line", line });
	};

	const scheduleRestart = () => {
		if (disposed) return;
		timer = setTimeout(start, nextDelayMs(state.failures));
	};

	const handleExit = () => {
		watcher = undefined;
		rest = "";
		dispatch({ type: "exit" });
		scheduleRestart();
	};

	const start = async () => {
		try {
			const spawned = await zebar.shellSpawn(WATCHER_PROGRAM, [...WATCHER_ARGS]);
			if (disposed) {
				spawned.kill();
				return;
			}
			watcher = spawned;
			spawned.onStdout(onChunk);
			spawned.onExit(handleExit);
		} catch (error) {
			console.error(
				"[claude-status] spawn watcher",
				error instanceof Error ? error.name : typeof error,
			);
			handleExit();
		}
	};

	void start();

	onCleanup(() => {
		disposed = true;
		if (timer !== undefined) clearTimeout(timer);
		watcher?.kill();
	});

	return snapshot;
}
