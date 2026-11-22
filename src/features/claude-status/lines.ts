export function splitLines(
	rest: string,
	chunk: string,
): { lines: string[]; rest: string } {
	const parts = (rest + chunk).split("\n");
	const tail = parts[parts.length - 1] ?? "";
	const lines = parts.slice(0, -1).map((line) => line.replace(/\r$/, ""));
	return { lines, rest: tail };
}
