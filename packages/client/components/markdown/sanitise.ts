/**
 * Regex for matching execessive recursion of blockquotes and lists
 */
const RE_RECURSIVE =
  /(^(?:[>*+-][^\S\r\n]*){4})(?:[>][^\S\r\n]*|[*+-]+\s)+(.*$)/gm;

/**
 * Regex for matching multi-line blockquotes
 */
const RE_BLOCKQUOTE = /^(?:[^\S\r\n]*>[^\n]+\n?)+/gm;

/**
 * Regex for matching HTML tags
 */
const RE_HTML_TAGS = /^(?:<\/?[a-zA-Z0-9]+>)(?:.*$)/gm;

/**
 * Regex for matching empty lines
 */
const RE_EMPTY_LINE = /^\s*?$/gm;

/**
 * Regex for matching line starting with plus
 */
const RE_PLUS = /^\s*\+(?:$|[^+])/gm;

/**
 * Regex for matching non-breaking spaces in code blocks
 */
const RE_CODEBLOCK_EMPTY_LINE_FIX =
  /(?<=`{3}[\s\S]*)\n\u200B\n(?=[\s\S]*`{3})/gm;

const RE_SPOILER_URL = /(https?:\/\/[\w_.~!*''();:@&=+$,/?#[%-]+)\|\|/;

/**
 * Regex for matching the opening of a fenced code block
 */
const RE_FENCE = /^[^\S\r\n]*(`{3,}|~{3,})(.*)$/;

/**
 * Regex for matching the closing of a fenced code block
 */
const RE_FENCE_END = /^[^\S\r\n]*(`{3,}|~{3,})[^\S\r\n]*\r?$/;

interface Fence {
  character: string;
  length: number;
}

/**
 * Check whether a line opens a fenced code block
 * @param line Line to check
 */
function matchFence(line: string): Fence | null {
  const match = RE_FENCE.exec(line);
  if (!match) return null;

  const marker = match[1];

  // Backtick fence info strings cannot contain backticks
  if (marker[0] === "`" && match[2].includes("`")) return null;

  return { character: marker[0], length: marker.length };
}

/**
 * Check whether a line closes the given fenced code block
 * @param line Line to check
 * @param fence Fence being closed
 */
function matchFenceEnd(line: string, fence: Fence) {
  const match = RE_FENCE_END.exec(line);
  return (
    match !== null &&
    match[1][0] === fence.character &&
    match[1].length >= fence.length
  );
}

/**
 * Apply a replacement only outside fenced code blocks
 * @param content Input string
 * @param search Regex to replace
 * @param replacement Replacement string
 */
function replaceOutsideCodeblocks(
  content: string,
  search: RegExp,
  replacement: string,
) {
  const output: string[] = [];
  let text: string[] = [];
  let fence: Fence | null = null;

  function flushText() {
    if (text.length === 0) return;
    output.push(text.join("\n").replace(search, replacement));
    text = [];
  }

  for (const line of content.split("\n")) {
    if (fence) {
      output.push(line);
      if (matchFenceEnd(line, fence)) {
        fence = null;
      }
      continue;
    }

    const nextFence = matchFence(line);
    if (nextFence) {
      flushText();
      output.push(line);
      fence = nextFence;
      continue;
    }

    text.push(line);
  }

  flushText();
  return output.join("\n");
}

/**
 * Sanitise Markdown input before rendering
 * @param content Input string
 * @returns Sanitised string
 */
export function sanitise(content: string) {
  const sanitised = content
    // Strip excessive blockquote or list indentation
    .replace(RE_RECURSIVE, (_, m0, m1) => m0 + m1)

    // Append empty character if string starts with html tag
    // This is to avoid inconsistencies in rendering Markdown inside/after HTML tags
    // https://github.com/revoltchat/revite/issues/733
    .replace(RE_HTML_TAGS, "\u200B$&")

    // Append empty character if line starts with a plus
    // which would usually open a new list but we want
    // to avoid that behaviour in our case.
    .replace(RE_PLUS, "\u200B$&")

    // Replace empty lines with non-breaking space
    // because remark renderer is collapsing empty
    // or otherwise whitespace-only lines of text
    .replace(RE_EMPTY_LINE, "\n\u200B\n")

    // Reverts previous empty line operation specifically for codeblocks.
    // Hacky solution, I know, but so far I haven't found a more elegant
    // way of achieving this.
    .replace(RE_CODEBLOCK_EMPTY_LINE_FIX, "");

  return (
    replaceOutsideCodeblocks(sanitised, RE_BLOCKQUOTE, "$&\n")
      // Prevent spoilers from breaking on links at end
      .replace(RE_SPOILER_URL, "$1 ||")
  );
}

/**
 * Replace \u200B with break elements
 */
export function remarkInsertBreaks() {
  return (tree: import("hast").Root) => {
    /**
     * Process element and sub-tree
     * @param element Element
     * @returns Element
     */
    function recurse(
      element: Record<string, unknown> & { children: unknown[] },
    ): unknown {
      if (element.type === "text") {
        if (element.value === "\u200B") {
          return {
            type: "element",
            tagName: "br",
            properties: {},
            children: [],
          };
        }
      }

      return {
        ...element,
        children: element.children?.map((child) => recurse(child as never)),
      };
    }

    return recurse(tree as never) as typeof tree;
  };
}
