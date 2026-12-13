export type ContainerNode = { handle: number } | { children: readonly ContainerNode[] };
export type WorkspaceNode = { name: string; children: readonly ContainerNode[] };

function handlesOf(nodes: readonly ContainerNode[]): number[] {
	return nodes.flatMap((node) =>
		"handle" in node ? [node.handle] : handlesOf(node.children),
	);
}

export function toHandleWorkspaceMap(
	workspaces: readonly WorkspaceNode[],
): ReadonlyMap<number, string> {
	return new Map(
		workspaces.flatMap((ws) =>
			handlesOf(ws.children).map((handle): [number, string] => [handle, ws.name]),
		),
	);
}
