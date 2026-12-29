import { createSignal, JSXElement, Show, splitProps } from "solid-js";

import { Collapse, Symbol } from "@revolt/ui";
import "mdui/components/list-item.js";
import "mdui/components/list-subheader.js";
import "mdui/components/list.js";
import { css, cva } from "styled-system/css";

import {
  customElementHooks,
  splitDataProps,
  usePart,
} from "../utils/selectorHooks";

/**
 * Lists are continuous, vertical indexes of text and images
 *
 * @library MDUI
 * @specification https://m3.material.io/components/lists
 */
export function List(props: { children: JSXElement }) {
  return <mdui-list>{props.children}</mdui-list>;
}

/**
 * A subheader used in a list
 */
function ListSubheader(props: { children: JSXElement }) {
  return (
    <mdui-list-subheader class={subheader()}>
      {props.children}
    </mdui-list-subheader>
  );
}

List.Subheader = ListSubheader;

const subheader = cva({
  base: {
    paddingInline: "var(--gap-lg)",
  },
});

/**
 * An item that appears in a list
 */
function ListItem(props: {
  children: JSXElement;
  id?: string;
  rounded?: boolean;
  disabled?: boolean;
  nonclickable?: boolean;
  onClick?: () => void;
}) {
  const [hooks, others] = splitDataProps(props);

  return (
    <mdui-list-item
      class={listitem()}
      {...customElementHooks(hooks)}
      {...others}
    />
  );
}

List.Item = ListItem;

const listitem = cva({
  base: {
    minHeight: 0,
  },
});

const collapseList = cva({
  base: {
    "& [slot='end-icon']": {
      transition: "transform var(--transitions-fast)",
      "&.open": {
        transform: "rotate(180deg)",
      },
    },
  },
});

function CollapseListItem(props: {
  id?: string;
  children: JSXElement;
  header?: JSXElement;
  rounded?: boolean;
  disabled?: boolean;
  onClick?: () => void;

  /**
   * Called when the item expands or collapses
   */
  onOpenChange?: (open: boolean) => void;

  /**
   * Class for the whole item while open, replacing the default colours
   */
  openClass?: string;
}) {
  // data-* props describe the whole item, not only its header
  const [hooks, others] = splitDataProps(props);
  const [local, remote] = splitProps(others, [
    "children",
    "header",
    "onOpenChange",
    "openClass",
  ]);
  const [open, setOpen] = createSignal(false, { name: "open" });
  const part = usePart();

  return (
    <Collapse.Item
      {...hooks}
      value={props.id}
      onOpen={() => {
        setOpen(true);
        local.onOpenChange?.(true);
      }}
      onClose={() => {
        setOpen(false);
        local.onOpenChange?.(false);
      }}
      class={
        open()
          ? (local.openClass ??
            css({
              backgroundColor: "var(--md-sys-color-secondary-container)",
              color: "var(--md-sys-color-on-secondary-container)",
            }))
          : ""
      }
    >
      <Show when={local.header}>
        <mdui-list-item
          active={open()}
          class={collapseList()}
          slot="header"
          {...remote}
        >
          {local.header}
          <div
            {...part("item-arrow")}
            data-state={open() ? "open" : "closed"}
            class={open() ? "open" : ""}
            slot="end-icon"
          >
            <Symbol>arrow_drop_down</Symbol>
          </div>
        </mdui-list-item>
      </Show>
      <Show when={open()}>{local.children}</Show>
    </Collapse.Item>
  );
}

List.Collapse = CollapseListItem;
