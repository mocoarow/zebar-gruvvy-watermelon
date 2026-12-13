import { describe, expect, it } from "vitest";
import { toHandleWorkspaceMap } from "./workspace-handles";

describe("toHandleWorkspaceMap", () => {
	it("should_mapHandleToWorkspaceName_when_windowIsDirectChild", () => {
		// given
		const workspaces = [{ name: "1", children: [{ handle: 10 }] }];

		// when
		const result = toHandleWorkspaceMap(workspaces);

		// then
		expect(result).toEqual(new Map([[10, "1"]]));
	});

	it("should_mapHandleToWorkspaceName_when_windowIsNestedInSplit", () => {
		// given
		const workspaces = [
			{ name: "2", children: [{ children: [{ children: [{ handle: 20 }] }] }] },
		];

		// when
		const result = toHandleWorkspaceMap(workspaces);

		// then
		expect(result).toEqual(new Map([[20, "2"]]));
	});

	it("should_mapEachWorkspace_when_multipleWorkspaces", () => {
		// given
		const workspaces = [
			{ name: "1", children: [{ handle: 10 }] },
			{ name: "2", children: [{ handle: 20 }] },
		];

		// when
		const result = toHandleWorkspaceMap(workspaces);

		// then
		expect(result).toEqual(
			new Map([
				[10, "1"],
				[20, "2"],
			]),
		);
	});

	it("should_returnEmptyMap_when_workspacesHaveNoWindows", () => {
		// given
		const workspaces = [{ name: "1", children: [{ children: [] }] }];

		// when
		const result = toHandleWorkspaceMap(workspaces);

		// then
		expect(result.size).toBe(0);
	});
});
