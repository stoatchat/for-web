import type { Diagnostic } from "@codemirror/lint";

import { validate } from "csstree-validator";

/**
 * A CSS diagnostic with the line/column of the offending character, so the
 * error list can show where the problem is.
 */
export interface CssDiagnostic extends Diagnostic {
  line: number;
  column: number;
}

/** Convert a character offset into a 1-based line/column pair. */
function offsetToLineCol(css: string, offset: number) {
  let line = 1;
  let column = 1;

  for (let i = 0; i < offset && i < css.length; i++) {
    if (css[i] === "\n") {
      line++;
      column = 1;
    } else {
      column++;
    }
  }

  return { line, column };
}

function diagnostic(css: string, from: number, message: string): CssDiagnostic {
  const { line, column } = offsetToLineCol(css, from);

  return {
    from,
    to: Math.min(from + 1, css.length),
    severity: "error",
    message,
    source: "CSS",
    line,
    column,
  };
}

/**
 * csstree-validator is permissive about unclosed blocks/comments/strings.
 * Catch those locally so the editor still flags incomplete CSS.
 */
function structuralErrors(css: string): CssDiagnostic[] {
  const errors: CssDiagnostic[] = [];
  const braces: number[] = [];
  let inComment = false;
  let commentStart = 0;
  let quote: "'" | '"' | undefined;
  let quoteStart = 0;

  for (let i = 0; i < css.length; i++) {
    const char = css[i];
    const next = css[i + 1];

    if (inComment) {
      if (char === "*" && next === "/") {
        inComment = false;
        i++;
      }
      continue;
    }

    if (quote) {
      if (char === "\\") {
        i++;
      } else if (char === quote) {
        quote = undefined;
      }
      continue;
    }

    if (char === "/" && next === "*") {
      inComment = true;
      commentStart = i;
      i++;
    } else if (char === '"' || char === "'") {
      quote = char;
      quoteStart = i;
    } else if (char === "{") {
      braces.push(i);
    } else if (char === "}") {
      const open = braces.pop();
      if (open === undefined) {
        errors.push(diagnostic(css, i, "Unexpected `}`"));
      }
    }
  }

  if (inComment) {
    errors.push(diagnostic(css, commentStart, "Unclosed comment"));
  }
  if (quote) {
    errors.push(diagnostic(css, quoteStart, "Unclosed string"));
  }
  for (const open of braces) {
    errors.push(diagnostic(css, open, "Unclosed block `{`"));
  }

  return errors;
}

/**
 * Validate CSS locally and turn the result into CodeMirror diagnostics.
 *
 * csstree-validator reports the exact range (offset/loc) of each error, which
 * lets the editor underline the offending character instead of the whole line.
 */
export function validateCss(css: string): CssDiagnostic[] {
  const length = css.length;
  const diagnostics: CssDiagnostic[] = [];

  for (const error of validate(css)) {
    const start = error.loc?.start.offset ?? error.offset ?? 0;
    const end = error.loc?.end.offset ?? start + 1;

    const from = Math.max(0, Math.min(start, length));
    const to = Math.max(from + 1, Math.min(end, length));
    const { line, column } = offsetToLineCol(css, from);

    diagnostics.push({
      from,
      to,
      severity: "error",
      message: error.message || error.name,
      source: "CSS",
      line,
      column,
    });
  }

  diagnostics.push(...structuralErrors(css));

  return diagnostics.sort((a, b) => a.from - b.from);
}
