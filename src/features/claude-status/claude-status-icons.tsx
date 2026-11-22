import { For, type JSX } from "solid-js";
import type { ClaudeState } from "./snapshot";

const ICONS: Record<ClaudeState, { glyph: string; label: string; color: string }> = {
  running: { glyph: "▶", label: "実行中", color: "text-red-500" },
  stopped: { glyph: "●", label: "入力待ち", color: "text-yellow-400" },
};

export function ClaudeStatusIcons(props: {
  states: readonly ClaudeState[];
}): JSX.Element {
  return (
    <For each={props.states}>
      {(state) => (
        <span
          class={`ml-1 ${ICONS[state].color}`}
          role="img"
          title={ICONS[state].label}
          aria-label={ICONS[state].label}
        >
          {ICONS[state].glyph}
        </span>
      )}
    </For>
  );
}
