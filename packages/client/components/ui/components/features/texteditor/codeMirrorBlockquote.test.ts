import { insertNewlineAndIndent } from "@codemirror/commands";
import {
  insertNewlineContinueMarkup,
  markdown,
  markdownLanguage,
} from "@codemirror/lang-markdown";
import {
  EditorSelection,
  EditorState,
  StateCommand,
  Transaction,
} from "@codemirror/state";
import { describe, expect, test } from "vitest";

import {
  exitEmptyBlockquote,
  isLazyBlockquoteLine,
} from "./codeMirrorBlockquote";

function runCommand(
  state: EditorState,
  command: StateCommand,
): { handled: boolean; state: EditorState } {
  let next = state;
  const handled = command({
    state,
    dispatch: (tr: Transaction) => {
      next = tr.state;
    },
  });
  return { handled, state: next };
}

function createState(doc: string, selection: number | { anchor: number }) {
  return EditorState.create({
    doc,
    selection:
      typeof selection === "number" ? { anchor: selection } : selection,
    extensions: [markdown({ base: markdownLanguage })],
  });
}

function pressEnter(doc: string, selection: number | { anchor: number }) {
  const { handled, state } = runCommand(
    createState(doc, selection),
    exitEmptyBlockquote,
  );

  return {
    handled,
    doc: state.doc.toString(),
    selection: state.selection.main,
  };
}

function pressDefaultEnter(doc: string, selection: number) {
  let state = createState(doc, selection);
  if (isLazyBlockquoteLine(state)) {
    return runCommand(state, insertNewlineAndIndent).state;
  }
  const continued = runCommand(state, insertNewlineContinueMarkup);
  if (continued.handled) return continued.state;
  state = runCommand(state, insertNewlineAndIndent).state;
  return state;
}

describe("exitEmptyBlockquote", () => {
  test("exits the quote when pressing Enter on an empty quote line", () => {
    const result = pressEnter("> hello\n> ", 10);
    expect(result.handled).toBe(true);
    expect(result.doc).toBe("> hello\n");
    expect(result.selection.from).toBe(8);
  });

  test("does not continue the quote on text typed after exiting", () => {
    const exit = pressEnter("> hello\n> ", 10);
    expect(exit.doc).toBe("> hello\n");

    const typed = exit.doc + "outside";
    const afterEnter = pressDefaultEnter(typed, typed.length);
    expect(afterEnter.doc.toString()).toBe("> hello\noutside\n");
    expect(afterEnter.selection.main.from).toBe(16);
  });

  test("continues at the outer quote depth when exiting a nested quote", () => {
    const result = pressEnter("> > hello\n> > ", 14);
    expect(result.handled).toBe(true);
    expect(result.doc).toBe("> > hello\n> >\n> ");
    expect(result.selection.from).toBe(16);
  });

  test("handles nested quotes without spaces", () => {
    const result = pressEnter(">> hello\n>> ", 12);
    expect(result.handled).toBe(true);
    expect(result.doc).toBe(">> hello\n>>\n> ");
    expect(result.selection.from).toBe(14);
  });

  test("continues at the correct depth when exiting a deeply nested quote", () => {
    const result = pressEnter("> > > hello\n> > > ", 18);
    expect(result.handled).toBe(true);
    expect(result.doc).toBe("> > > hello\n> > >\n> > ");
    expect(result.selection.from).toBe(22);
  });

  test("does not handle non-empty quote lines", () => {
    expect(pressEnter("> hello", 7).handled).toBe(false);
  });

  test("does not handle lines that are not empty quotes", () => {
    expect(pressEnter("> hello\n> world", 15).handled).toBe(false);
  });

  test("does not handle quote-looking lines inside fenced code blocks", () => {
    expect(pressEnter("```\n> \n```", 6).handled).toBe(false);
    expect(pressEnter("> ```\n> > \n> ```", 10).handled).toBe(false);
  });

  test("does not handle empty quote lines when there is a selection", () => {
    expect(pressEnter("> hello\n> ", { anchor: 8 }).handled).toBe(false);
  });

  test("does not handle cursor before the quote marker", () => {
    expect(pressEnter("> hello\n> ", 8).handled).toBe(false);
  });

  test("handles an empty quote line when the cursor is after the marker", () => {
    expect(pressEnter("> ", 1).handled).toBe(true);
  });

  test("does not handle quote markers with content after them", () => {
    expect(pressEnter("> text", 6).handled).toBe(false);
  });

  test("requires an empty selection range", () => {
    const state = EditorState.create({
      doc: "> hello\n> ",
      selection: EditorSelection.range(8, 10),
      extensions: [markdown({ base: markdownLanguage })],
    });
    expect(exitEmptyBlockquote({ state, dispatch: () => undefined })).toBe(
      false,
    );
  });
});

function lazyBlockquoteAt(doc: string) {
  return isLazyBlockquoteLine(createState(doc, doc.length));
}

describe("isLazyBlockquoteLine", () => {
  test("detects a continuation line without a quote marker", () => {
    expect(lazyBlockquoteAt("> hello\nworld")).toBe(true);
  });

  test("detects an indented continuation line without a quote marker", () => {
    expect(lazyBlockquoteAt("> hello\n  world")).toBe(true);
  });

  test("does not detect lines with an explicit quote marker", () => {
    expect(lazyBlockquoteAt("> hello\n> world")).toBe(false);
    expect(lazyBlockquoteAt("> hello\n  > world")).toBe(false);
  });

  test("does not detect lines outside a blockquote", () => {
    expect(lazyBlockquoteAt("hello\nworld")).toBe(false);
    expect(lazyBlockquoteAt("> hello\n\nworld")).toBe(false);
  });

  test("does not detect lines inside fenced code blocks", () => {
    expect(isLazyBlockquoteLine(createState("```\nworld\n```", 9))).toBe(false);
  });

  test("requires an empty selection range", () => {
    const doc = "> hello\nworld";
    const state = EditorState.create({
      doc,
      selection: EditorSelection.range(8, doc.length),
      extensions: [markdown({ base: markdownLanguage })],
    });
    expect(isLazyBlockquoteLine(state)).toBe(false);
  });
});
