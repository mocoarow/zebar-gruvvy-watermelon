const baseDelayMs = 1000;
const maxDelayMs = 30000;

export function nextDelayMs(failures: number): number {
	const exponent = Math.max(failures - 1, 0);
	return Math.min(baseDelayMs * 2 ** exponent, maxDelayMs);
}
