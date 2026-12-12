import { JSX } from "solid-js";

import { styled } from "styled-system/jsx";

import { Symbol } from "../utils/Symbol";

import { useDevice } from "@revolt/common";
import { Row } from "../layout";
import { BreakingText } from "../utils";
import { Text } from "./Text";

interface Props {
  /**
   * Material Symbol shown before the content
   */
  icon?: string;
  /**
   * The contents of the notice. Except in extreme circumstances, this should
   * be a single <Trans> node.
   */
  children: JSX.Element;
}

/**
 * Inline notice used to call out important information within a page or dialog
 *
 * Material 3 has no dedicated inline notice component, so this is built to
 * match the equivelent UI on android.
 *
 * @reference https://github.com/stoatchat/for-android/blob/e469727fa79029af4bd728869b39d9b4dd33bd97/shared/src/commonMain/kotlin/chat/stoat/composables/generic/InfoNotice.kt
 */
export function Notice(props: Props) {
  const { layout } = useDevice();
  return (
    <Base role="status">
      <Row align gap="lg">
        <Symbol size={layout() === "phone" ? 20 : 24}>
          {props.icon ?? "info"}
        </Symbol>
        <BreakingText>
          <Text class="label" size={layout() === "phone" ? "medium" : "large"}>
            {props.children}
          </Text>
        </BreakingText>
      </Row>
    </Base>
  );
}

const Base = styled("div", {
  base: {
    display: "flex",
    alignItems: "center",
    gap: "var(--gap-md)",
    padding: "var(--gap-lg) var(--gap-lg)",
    borderRadius: "var(--borderRadius-md)",
    color: "var(--md-sys-color-on-secondary-container)",
    background: "var(--md-sys-color-secondary-container)",

    _phone: {
      padding: "var(--gap-md) var(--gap-lg)",
      borderRadius: "var(--borderRadius-lg)",
    },
  },
});
