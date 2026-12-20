import { styled } from "styled-system/jsx";

/**
 * Container to allow text breaking
 */
export const BreakingText = styled("div", {
  base: {
    wordBreak: "break-word",

    "& *": {
      wordBreak: "break-word",
    },
  },
});
