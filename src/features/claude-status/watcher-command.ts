export const WATCHER_PROGRAM = "powershell";
export const WATCHER_ARGS: readonly string[] = [
	"-NoProfile",
	"-NonInteractive",
	"-ExecutionPolicy",
	"Bypass",
	"-Command",
	"& (Join-Path $env:USERPROFILE '.glzr\\zebar\\bar-gruvvy-claude\\scripts\\watch.ps1')",
];
