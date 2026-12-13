import { z } from "zod";

export type ClaudeState = "running" | "stopped";
export type WatcherSnapshot = {
	bootTime: string;
	files: {
		name: string;
		mtime: string;
		content: string;
		pidExists?: boolean | null;
	}[];
	distros?: Record<string, string | null>;
	running?: string[];
};
export type LocateWorkspace = (handle: number) => string | undefined;

type SnapshotFile = WatcherSnapshot["files"][number];
type Entry = { name: string; workspace: string; state: ClaudeState; startedAtMs: number };
type Status = z.infer<typeof statusSchema>;

const snapshotSchema = z.object({
	bootTime: z.string(),
	files: z.array(
		z.object({
			name: z.string(),
			mtime: z.string(),
			content: z.string(),
			pidExists: z.boolean().nullable().optional(),
		}),
	),
	distros: z.record(z.string(), z.string().nullable()).optional(),
	running: z.array(z.string()).optional(),
});

const statusSchema = z.object({
	workspace: z.string().nullable(),
	state: z.enum(["running", "stopped"]),
	started_at: z.string(),
	window_handle: z.number().nullable().optional(),
	pid: z.number().nullable().optional(),
	boot_id: z.string().nullable().optional(),
	distro: z.string().nullable().optional(),
});

export function parseSnapshotLine(line: string): WatcherSnapshot | undefined {
	try {
		const result = snapshotSchema.safeParse(JSON.parse(line));
		return result.success ? result.data : undefined;
	} catch {
		return undefined;
	}
}

function sameName(a: string, b: string): boolean {
	return a.toLowerCase() === b.toLowerCase();
}

function isStale(file: SnapshotFile, status: Status, s: WatcherSnapshot): boolean {
	if (file.pidExists === false) return true;
	const { distro, boot_id: bootId } = status;
	if (distro == null) return false;
	if (s.running !== undefined && !s.running.some((r) => sameName(r, distro))) {
		return true;
	}
	const current = Object.entries(s.distros ?? {}).find(([name]) =>
		sameName(name, distro),
	)?.[1];
	return current != null && bootId != null && current !== bootId;
}

function placeIn(status: Status, locate: LocateWorkspace): string | undefined {
	if (status.window_handle == null) return status.workspace ?? undefined;
	return locate(status.window_handle);
}

function toEntry(
	file: SnapshotFile,
	s: WatcherSnapshot,
	bootMs: number,
	locate: LocateWorkspace,
): Entry | undefined {
	const mtimeMs = Date.parse(file.mtime);
	if (Number.isNaN(mtimeMs) || mtimeMs < bootMs) return undefined;
	let json: unknown;
	try {
		json = JSON.parse(file.content);
	} catch {
		return undefined;
	}
	const parsed = statusSchema.safeParse(json);
	if (!parsed.success || isStale(file, parsed.data, s)) return undefined;
	const workspace = placeIn(parsed.data, locate);
	const startedAtMs = Date.parse(parsed.data.started_at);
	if (workspace === undefined || Number.isNaN(startedAtMs)) return undefined;
	return { name: file.name, workspace, state: parsed.data.state, startedAtMs };
}

function compareEntries(a: Entry, b: Entry): number {
	if (a.startedAtMs !== b.startedAtMs) return a.startedAtMs - b.startedAtMs;
	if (a.name === b.name) return 0;
	return a.name < b.name ? -1 : 1;
}

export function toWorkspaceStates(
	s: WatcherSnapshot,
	locate: LocateWorkspace,
): ReadonlyMap<string, readonly ClaudeState[]> {
	const bootMs = Date.parse(s.bootTime);
	if (Number.isNaN(bootMs)) return new Map();
	const entries = s.files
		.map((file) => toEntry(file, s, bootMs, locate))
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
