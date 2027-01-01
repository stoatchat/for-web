import { syntaxTree } from "@codemirror/language";
import { EditorSelection, EditorState, StateCommand } from "@codemirror/state";

/** Line containing only blockquote markers and whitespace */
const RE_EMPTY_BLOCKQUOTE = /^[^\S\r\n]*(?:>[^\S\r\n]*)+$/;

/** Line starting with an explicit blockquote marker */
const RE_BLOCKQUOTE_PREFIX = /^[^\S\r\n]*>/;

/** Check if cursor is on a lazy (marker-less) blockquote continuation line */
export function isLazyBlockquoteLine(state: EditorState): boolean {
  const range = state.selection.main;
  if (!range.empty) return false;

  const line = state.doc.lineAt(range.from);
  if (RE_BLOCKQUOTE_PREFIX.test(line.text)) return false;

  let node = syntaxTree(state).resolveInner(range.from, -1);
  while (node.name !== "Blockquote") {
    if (node.name === "FencedCode" || node.name === "CodeBlock") return false;
    const parent = node.parent;
    if (!parent) return false;
    node = parent;
  }
  return true;
}

/** Exit a blockquote when pressing Enter on an empty quote line */
export const exitEmptyBlockquote: StateCommand = ({ state, dispatch }) => {
  const range = state.selection.main;
  if (!range.empty) return false;

  const line = state.doc.lineAt(range.from);
  if (!RE_EMPTY_BLOCKQUOTE.test(line.text)) return false;

  const marker = line.text.lastIndexOf(">");
  if (range.from < line.from + marker + 1) return false;

  let node = syntaxTree(state).resolveInner(range.from, -1);
  while (node.name !== "Blockquote") {
    if (node.name !== "QuoteMark") return false;
    const parent = node.parent;
    if (!parent) return false;
    node = parent;
  }

  const outerPrefix = line.text.slice(0, marker);

  // Nested quote: keep markers as separator, continue at outer depth
  if (outerPrefix.includes(">")) {
    const newLinePrefix = outerPrefix.endsWith(">")
      ? `${outerPrefix} `
      : outerPrefix;
    const separator = line.text.trimEnd();
    const from = line.from + separator.length;
    const insert = state.lineBreak + newLinePrefix;

    dispatch(
      state.update({
        changes: { from, to: line.to, insert },
        selection: EditorSelection.cursor(from + insert.length),
        scrollIntoView: true,
        userEvent: "input",
      }),
    );

    return true;
  }

  // Top-level quote: remove the marker
  const from = line.from + marker;

  dispatch(
    state.update({
      changes: { from, to: line.to },
      selection: EditorSelection.cursor(from),
      scrollIntoView: true,
      userEvent: "input",
    }),
  );

  return true;
};
