import { JSX, createSignal, onMount } from "solid-js";

import { styled } from "styled-system/jsx";

const Codeblock = styled("pre", {
  base: {
    color: "var(--code-foreground, #c9d1d9)",
    background: "var(--code-background, #0d1117)",

    width: "fit-content",

    padding: "var(--gap-md)",
    marginY: "var(--gap-sm)",
    borderRadius: "var(--code-radius, var(--borderRadius-md))",

    wordWrap: "break-word",
    whiteSpace: "pre-wrap",

    // the highlight theme is in the base layer, so this wins without !important
    "&> code": {
      color: "inherit",
      background: "transparent",
    },
  },
});

/**
 * Render a code block with copy text button
 */
export function RenderCodeblock(props: {
  children: JSX.Element;
  class?: string;
}) {
  let ref!: HTMLPreElement;
  const [language, setLanguage] = createSignal<string>();

  // the highlighter only marks the language on the inner <code>
  onMount(() =>
    setLanguage(
      ref.querySelector("code")?.className.match(/language-([\w-]+)/)?.[1],
    ),
  );

  return (
    <Codeblock
      ref={ref}
      data-component="markdown"
      data-part="codeblock"
      data-language={language()}
    >
      {props.children}
    </Codeblock>
  );
}
