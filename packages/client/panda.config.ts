import { defineConfig } from "@pandacss/dev";
import Breakpoint from "./components/common/Breakpoint";

const condExt: Record<string, string> = {};

//Load breakpoint conditions
for (const bp in Breakpoint) {
  condExt[bp] = `@media ${Breakpoint[bp as keyof typeof Breakpoint]}`;
}

export default defineConfig({
  // Whether to use css reset
  preflight: true,

  // Where to look for your css declarations
  include: ["./src/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],

  conditions: { extend: condExt },

  // Useful for theme customization
  theme: {
    extend: {
      keyframes: {
        materialPhysicsButtonSelect: {
          "0%": {
            paddingInline: "var(--padding-inline)",
          },
          "50%": {
            paddingInline: "calc(var(--padding-inline) + 8px)",
          },
          "100%": {
            paddingInline: "var(--padding-inline)",
          },
        },
        scrimFadeIn: {
          "0%": {
            background: "transparent",
          },
          "100%": {
            background: "var(--background)",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
          },
        },
        slideIn: {
          "0%": {
            transform: "translateY(var(--translateY))",
          },
          "100%": {
            transform: "translateY(0px)",
          },
        },
        highlightMessage: {
          "0%": {
            background: "transparent",
          },
          "5%": {
            background:
              "var(--message-highlight-background, var(--md-sys-color-primary-container))",
            color:
              "var(--message-highlight-foreground, var(--md-sys-color-on-primary-container))",
          },
          "95%": {
            background:
              "var(--message-highlight-background, var(--md-sys-color-primary-container))",
            color:
              "var(--message-highlight-foreground, var(--md-sys-color-on-primary-container))",
          },
          "100%": {
            background: "transparent",
          },
        },
        highlightMessageInfo: {
          "0%": {
            color: "inherit",
          },
          "5%": {
            color:
              "var(--message-highlight-foreground, var(--md-sys-color-on-primary-container))",
          },
          "95%": {
            color:
              "var(--message-highlight-foreground, var(--md-sys-color-on-primary-container))",
          },
          "100%": {
            color: "inherit",
          },
        },
        skeletonShimmer: {
          "0%": {
            backgroundPosition: "200% 0",
          },
          "100%": {
            backgroundPosition: "-200% 0",
          },
        },
        authHintIn: {
          "0%": {
            opacity: 0,
            transform: "translateY(4px)",
          },
          "100%": {
            opacity: 1,
            transform: "translateY(0)",
          },
        },
        authDotIn: {
          "0%": {
            opacity: 0,
            transform: "translateY(8px)",
          },
          "100%": {
            opacity: 1,
            transform: "translateY(0)",
          },
        },
      },
    },
  },

  // The output directory for your css system
  outdir: "styled-system",

  // Enable jsx code gen
  jsxFramework: "solid",

  hash: true,
  minify: true,
});
