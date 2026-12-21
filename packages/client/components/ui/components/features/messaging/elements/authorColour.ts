import { css } from "styled-system/css";

/**
 * Author name colour, the role colour unless overridden by custom CSS
 *
 * Set on the coloured name itself (see ColouredText), so that
 * --message-author-color only affects author names, and
 * --message-author-default-color only names without a role colour.
 * Shared by messages and replies to them.
 */
export const messageAuthorColour = css({
  "--_coloured-text-override": "var(--message-author-color)",
  "--_coloured-text-default": "var(--message-author-default-color)",
});
