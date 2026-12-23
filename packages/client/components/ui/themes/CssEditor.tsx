import {
  createEffect,
  createSignal,
  For,
  on,
  onCleanup,
  onMount,
  Show,
} from "solid-js";

import { defaultKeymap, history } from "@codemirror/commands";
import { css as cssLanguage } from "@codemirror/lang-css";
import { type Diagnostic, lintGutter, setDiagnostics } from "@codemirror/lint";
import { EditorState } from "@codemirror/state";
import { EditorView, keymap, lineNumbers } from "@codemirror/view";
import { css } from "styled-system/css";

import { baseTheme } from "../components/features/texteditor/codeMirrorTheme";
import { type CssDiagnostic, validateCss } from "./validateCss";

interface Props {
  /** Current CSS text. */
  value: string;
  /** Called when the user edits the CSS. */
  onChange: (value: string) => void;
}

/**
 * CSS editor with CodeMirror and local validation.
 *
 * Validation is driven explicitly (instead of relying on the linter plugin's
 * internal timer) so the check always runs on mount, on every edit and when a
 * document is imported. The diagnostics underline the exact offending
 * character, and the list below lets you jump to each error.
 */
export function CssEditor(props: Props) {
  const [diagnostics, setErrorList] = createSignal<CssDiagnostic[]>([]);
  let container: HTMLDivElement | undefined;
  let debounce: ReturnType<typeof setTimeout> | undefined;

  const view = new EditorView({
    state: EditorState.create({
      doc: props.value,
      extensions: [
        lineNumbers(),
        history(),
        keymap.of(defaultKeymap),
        cssLanguage(),
        lintGutter(),
        baseTheme,
        editorTheme,
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({
          spellcheck: "false",
          autocorrect: "off",
          autocapitalize: "off",
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            props.onChange(update.state.doc.toString());
            scheduleValidation();
          }
        }),
      ],
    }),
  });

  /** Validate the current document and push the result to CodeMirror + the list. */
  function validate() {
    const result = validateCss(view.state.doc.toString());
    setErrorList(result);
    view.dispatch(setDiagnostics(view.state, result as readonly Diagnostic[]));
  }

  function scheduleValidation() {
    if (debounce !== undefined) clearTimeout(debounce);
    debounce = setTimeout(validate, 300);
  }

  onMount(() => {
    container?.appendChild(view.dom);
    // Initial check (e.g. CSS restored from a previous session).
    validate();
  });

  // Reflect external changes (e.g. importing a .css file) into the editor.
  createEffect(
    on(
      () => props.value,
      (value) => {
        const current = view.state.doc.toString();
        if (value === current) return;

        view.dispatch({
          changes: { from: 0, to: current.length, insert: value },
          selection: { anchor: Math.min(value.length, current.length) },
        });
        validate();
      },
    ),
  );

  onCleanup(() => {
    if (debounce !== undefined) clearTimeout(debounce);
    view.destroy();
  });

  function jumpTo(diagnostic: CssDiagnostic) {
    view.focus();
    view.dispatch({
      selection: { anchor: diagnostic.from, head: diagnostic.to },
      effects: EditorView.scrollIntoView(diagnostic.from, { y: "center" }),
    });
  }

  return (
    <div class={wrapper}>
      <div ref={container} class={host} />
      <Show when={diagnostics().length > 0}>
        <div class={errorList}>
          <For each={diagnostics()}>
            {(diagnostic) => (
              <button
                type="button"
                class={errorItem}
                onClick={() => jumpTo(diagnostic)}
              >
                <span class={errorLocation}>
                  {diagnostic.line}:{diagnostic.column}
                </span>
                <span>{diagnostic.message}</span>
              </button>
            )}
          </For>
        </div>
      </Show>
    </div>
  );
}

const editorTheme = EditorView.theme({
  "&": {
    height: "260px",
    fontFamily: "var(--fonts-monospace)",
    fontSize: "var(--message-size)",
    border: "1px solid var(--md-sys-color-outline)",
    borderRadius: "var(--borderRadius-sm)",
    overflow: "hidden",
  },
  ".cm-scroller": {
    fontFamily: "var(--fonts-monospace)",
  },
  ".cm-gutters": {
    background: "var(--md-sys-color-surface-container-low)",
    color: "var(--md-sys-color-on-surface-variant)",
    border: "none",
  },
  ".cm-lintRange-error": {
    backgroundImage: "none",
    textDecoration: "underline wavy var(--md-sys-color-error)",
    textUnderlineOffset: "3px",
  },
});

const wrapper = css({
  display: "flex",
  flexDirection: "column",
  gap: "sm",
  minWidth: 0,
});

const host = css({ minWidth: 0 });

const errorList = css({
  display: "flex",
  flexDirection: "column",
  gap: "xxs",
  maxHeight: "120px",
  overflowY: "auto",
});

const errorItem = css({
  display: "flex",
  gap: "sm",
  padding: "xxs",
  border: "none",
  background: "none",
  color: "var(--md-sys-color-error)",
  font: "inherit",
  fontSize: "sm",
  textAlign: "left",
  cursor: "pointer",
  _hover: { textDecoration: "underline" },
});

const errorLocation = css({
  flex: "none",
  fontFamily: "var(--fonts-monospace)",
  color: "var(--md-sys-color-on-surface-variant)",
});
