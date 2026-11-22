import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WATCHER_ARGS, WATCHER_PROGRAM } from "./watcher-command";

type ShellCommand = { program: string; argsRegex: string };

function readShellCommand(): ShellCommand {
	const zpack = JSON.parse(readFileSync("zpack.json", "utf8"));
	const commands: ShellCommand[] = zpack.widgets[0].privileges.shellCommands;
	if (commands.length !== 1) throw new Error("expected one shellCommands entry");
	return commands[0] as ShellCommand;
}

describe("zpack.json shellCommands", () => {
	it("should_matchArgsRegex_when_argsAreWatcherArgs", () => {
		// given
		const { argsRegex } = readShellCommand();

		// when
		const matched = new RegExp(argsRegex).test(WATCHER_ARGS.join(" "));

		// then
		expect(matched).toBe(true);
	});

	it("should_putCommandLast_when_argsAreWatcherArgs", () => {
		// given
		const args = WATCHER_ARGS;

		// when
		const commandFlagIndex = args.indexOf("-Command");

		// then
		expect(commandFlagIndex).toBe(args.length - 2);
	});

	it("should_keepCommandAsOneArg_when_argsAreWatcherArgs", () => {
		// given
		const args = WATCHER_ARGS;

		// when
		const command = args.at(-1);

		// then
		expect(command?.startsWith("& (Join-Path")).toBe(true);
	});

	it("should_rejectArgs_when_argsAreExtended", () => {
		// given
		const { argsRegex } = readShellCommand();

		// when
		const matched = new RegExp(argsRegex).test(`${WATCHER_ARGS.join(" ")} & calc`);

		// then
		expect(matched).toBe(false);
	});

	it("should_matchProgram_when_programIsWatcherProgram", () => {
		// given
		const { program } = readShellCommand();

		// when
		const expected = WATCHER_PROGRAM;

		// then
		expect(program).toBe(expected);
	});
});
