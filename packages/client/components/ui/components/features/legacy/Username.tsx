import { splitProps } from "solid-js";

import { typography } from "../../design/Text";
import { ColouredText } from "../../utils/ColouredText";

type Props = {
  /**
   * Username
   */
  username?: string;

  /**
   * Text colour
   */
  colour?: string;

  /**
   * Extra class for the coloured name itself, e.g. to set
   * --_coloured-text-override (see ColouredText)
   */
  textClass?: string;
};

/**
 * Username
 *
 * @deprecated this seems unideal
 */
export function Username(props: Props) {
  const [local, remote] = splitProps(props, [
    "username",
    "colour",
    "textClass",
  ]);

  return (
    <span {...remote} class={typography({ class: "label", size: "large" })}>
      <ColouredText colour={local.colour!} class={local.textClass}>
        {local.username}
      </ColouredText>
    </span>
  );
}
