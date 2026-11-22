export const WATCHER_PROGRAM = "powershell";
export const WATCHER_ARGS =
	"-NoProfile -NonInteractive -ExecutionPolicy Bypass -Command \"& (Join-Path $env:USERPROFILE '.glzr\\zebar\\bar-gruvvy-claude\\scripts\\watch.ps1')\"";
