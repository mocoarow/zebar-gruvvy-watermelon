import { z } from "zod";

export type ClaudeState = "running" | "stopped";
export type WatcherSnapshot = {
	bootTime: string;
	files: { name: string; mtime: string; content: string }[];
};

type SnapshotFile = WatcherSnapshot["files"][number];
type Entry = { name: string; workspace: string; state: ClaudeState; startedAtMs: number };

const snapshotSchema = z.object({
	bootTime: z.string(),
	files: z.array(
		z.object({ name: z.string(), mtime: z.string(), content: z.string() }),
	),
});

const statusSchema = z.object({
	workspace: z.string().nullable(),
	state: z.enum(["running", "stopped"]),
	started_at: z.string(),
});

export function parseSnapshotLine(line: string): WatcherSnapshot | undefined {
	try {
		const result = snapshotSchema.safeParse(JSON.parse(line));
		return result.success ? result.data : undefined;
	} catch {
		return undefined;
	}
}

function toEntry(file: SnapshotFile, bootMs: number): Entry | undefined {
	const mtimeMs = Date.parse(file.mtime);
	if (Number.isNaN(mtimeMs) || mtimeMs < bootMs) return undefined;
	let json: unknown;
	try {
		json = JSON.parse(file.content);
	} catch {
		return undefined;
	}
	const status = statusSchema.safeParse(json);
	if (!status.success || status.data.workspace === null) return undefined;
	const startedAtMs = Date.parse(status.data.started_at);
	if (Number.isNaN(startedAtMs)) return undefined;
	return {
		name: file.name,
		workspace: status.data.workspace,
		state: status.data.state,
		startedAtMs,
	};
}

function compareEntries(a: Entry, b: Entry): number {
	if (a.startedAtMs !== b.startedAtMs) return a.startedAtMs - b.startedAtMs;
	if (a.name === b.name) return 0;
	return a.name < b.name ? -1 : 1;
}

export function toWorkspaceStates(
	s: WatcherSnapshot,
): ReadonlyMap<string, readonly ClaudeState[]> {
	const bootMs = Date.parse(s.bootTime);
	if (Number.isNaN(bootMs)) return new Map();
	const entries = s.files
		.map((file) => toEntry(file, bootMs))
		.filter((entry): entry is Entry => entry !== undefined)
		.toSorted(compareEntries);
	const workspaces = [...new Set(entries.map((entry) => entry.workspace))];
	return new Map(
		workspaces.map((workspace) => [
			workspace,
			entries.filter((e) => e.workspace === workspace).map((e) => e.state),
		]),
	);
}
