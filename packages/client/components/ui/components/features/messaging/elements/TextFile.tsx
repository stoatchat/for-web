import { Match, Show, Switch, createSignal, onMount } from "solid-js";

import { Trans } from "@lingui/solid/macro";
import { File } from "@stoat/lib";
import { css } from "styled-system/css";
import { styled } from "styled-system/jsx";

import {
  MARKDOWN_FILE_EXTENSIONS,
  renderUntrustedMarkdown,
} from "@revolt/markdown";
import { Button, CircularProgress, Row, humanFileSize } from "@revolt/ui";

interface Props {
  /**
   * Relevant file
   */
  file: File;

  /**
   * Whether to render this file's content (Markdown Only)
   */
  showRenderedContent?: boolean;
}

/**
 * Text file container
 */
const Container = styled("div", {
  base: {
    display: "flex",
    overflow: "auto",
    scrollbarWidth: "thin",
    flexDirection: "column",
    paddingInline: "var(--gap-md)",
    paddingBlock: "var(--gap-sm)",
  },
});

/**
 * Maximum permissible size in bytes for auto loading text files
 */
const AUTO_LOAD_MAX_SIZE_BYTES = 50_000;

/**
 * Render contents of a text file
 */
export function TextFile(props: Props) {
  const [loading, setLoading] = createSignal(false);
  const [contents, setContents] = createSignal<string | undefined>(undefined);
  const isMarkdown = () =>
    MARKDOWN_FILE_EXTENSIONS.includes(
      props.file.filename?.split(".")?.at(-1)?.toLowerCase() ?? "",
    );

  /**
   * Load the file data
   */
  async function load() {
    setLoading(true);

    const res = await fetch(props.file.originalUrl);
    const data = await res.text();

    setContents(data);
  }

  onMount(() => {
    if (props.file.size && props.file.size <= AUTO_LOAD_MAX_SIZE_BYTES) {
      load();
    }
  });

  return (
    <Container>
      <Switch fallback={<CircularProgress />}>
        <Match
          when={
            !loading() &&
            !contents() &&
            (!props.file.size || props.file.size > AUTO_LOAD_MAX_SIZE_BYTES)
          }
        >
          <Row align justify grow>
            <Button variant="filled" onPress={load}>
              <Trans>Load file ({humanFileSize(props.file.size ?? 0)})</Trans>
            </Button>
          </Row>
        </Match>
        <Match when={typeof contents() !== "undefined"}>
          <Show
            when={isMarkdown() && props.showRenderedContent}
            fallback={
              <pre
                class={`stt-viewer-textraw ${css({
                  whiteSpace: "pre-wrap",

                  "& code": {
                    overflowWrap: "anywhere",
                  },
                })}`}
              >
                <code>{contents()}</code>
              </pre>
            }
          >
            <div class={`stt-file-textmd`}>
              <BreakText>{renderUntrustedMarkdown(contents()!)}</BreakText>
            </div>
          </Show>
        </Match>
      </Switch>
    </Container>
  );
}

const BreakText = styled("div", {
  base: {
    wordBreak: "break-word",

    "& .math": {
      overflowX: "auto",
      overflowY: "hidden",
      maxHeight: "100vh",
    },
  },
});
