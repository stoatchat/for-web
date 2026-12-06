import {
  Accessor,
  Component,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  For,
  JSX,
  Show,
} from "solid-js";
import { Dynamic } from "solid-js/web";
import { css, cva } from "styled-system/css";
import { typography } from "./Text";

type ID = string;

type TabOptions = {
  title: string;
  children: Component;

  hidden?: boolean;
  icon?: JSX.Element;
};

/**
 * Tabs organize content across different screens and views
 *
 * @specification https://m3.material.io/components/tabs
 * @example <caption>Unmanaged group</caption>
 * <TabGroup pages={{
 *    "bunny": {title: "Bunny", children: () => <span>🐇</span>}
 *  }}/>
 *
 * @example <caption>Managed group</caption>
 * const [page, setPage] = createSignal<string>("bunny")
 * <TabGroup
 *  pages={{
 *    "bunny": {title: "Bunny", children: () => <span>🐇</span>}
 *    "gifs": {title: "GIFs", children: () => <GifPicker />},
 *    "emoji": {title: "Emoji", children: () => <EmojiPicker />},
 *  }}
 *  currentPage={page()}
 *  onChange={(id) => setPage(id)} />
 */
export function TabGroup<T extends Record<ID, TabOptions>>(props: {
  pages: T;
  /**
   * Manage the current page. When omitted, the tab group manages its own state
   */
  currentPage?: Accessor<keyof T | undefined>;
  onChange?: (page: keyof T) => void;
  type?: "primary" | "secondary";
  fallback?: JSX.Element;
}) {
  const availablePages = createMemo(() =>
    Object.fromEntries(
      Object.entries(props.pages).filter(([_, p]) => !p.hidden),
    ),
  );

  const firstVisiblePage = (): ID | undefined => {
    for (const [id, page] of Object.entries(props.pages)) {
      if (!page.hidden) return id;
    }
    return undefined;
  };

  const [uncontrolledPage, setUncontrolledPage] = createSignal<ID | undefined>(
    firstVisiblePage(),
  );

  const currentPage = () =>
    props.currentPage ? props.currentPage() : (uncontrolledPage() as keyof T);

  const setPage = (page: keyof T) => {
    if (props.currentPage) {
      props.onChange?.(page);
    } else {
      setUncontrolledPage(page as ID);
    }
  };

  const activePage = createMemo(() => {
    const current = currentPage();
    if (current === undefined) return undefined;
    return availablePages()[current as string];
  });
  const tabType = () => props.type ?? "primary";
  const stripHidden = () => Object.keys(availablePages()).length <= 1;

  // Keep the active page valid if it becomes hidden while the group is mounted.
  createEffect(() => {
    const firstAvailable = Object.keys(availablePages())[0] as
      | keyof T
      | undefined;
    const current = currentPage();

    if (current === undefined && props.currentPage) return;
    if (activePage()) return;

    if (firstAvailable !== undefined) {
      setPage(firstAvailable);
    }
  });

  return (
    <div
      class={css({
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
      })}
    >
      <Show when={!stripHidden()}>
        <nav
          role="tablist"
          // @ts-expect-error this version of ts does not have types for focusgroup
          focusgroup="tablist"
          class={css({
            display: "inline-flex",
            justifyContent: "stretch",
            width: "100%",
            backgroundColor: "var(--md-sys-color-surface)",
          })}
        >
          <For each={Object.keys(availablePages())}>
            {(id) => {
              const page = () => availablePages()[id];
              return (
                <Tab
                  type={tabType()}
                  title={page()?.title ?? ""}
                  icon={page()?.icon}
                  id={id}
                  active={currentPage() === id}
                  onPress={() => setPage(id)}
                />
              );
            }}
          </For>
        </nav>
      </Show>
      <div
        role="tabpanel"
        tabindex={0}
        aria-label={stripHidden() ? (currentPage() as string) : undefined}
        aria-labelledby={activePage() ? (currentPage() as string) : undefined}
        class={groupSurface()}
      >
        <Show fallback={props.fallback} when={activePage()}>
          <Dynamic component={activePage()?.children} />
        </Show>
      </div>
    </div>
  );
}

function Tab(props: {
  title: string;
  id: string;
  type: "primary" | "secondary";
  active?: boolean;
  icon?: JSX.Element;
  onPress?: () => void;
}) {
  const titleid = createUniqueId();

  return (
    <button
      class={tabContainer({
        active: props.active,
        hasIcon: !!props.icon,
        type: props.type,
      })}
      role="tab"
      id={props.id}
      // eslint-disable-next-line solid/reactivity
      onClick={props.onPress}
      data-title={props.title}
      aria-selected={props.active}
    >
      <md-ripple />
      <Show when={props.icon}>{props.icon}</Show>
      <span id={titleid} class={typography({ class: "title", size: "small" })}>
        {props.title}
      </span>
    </button>
  );
}

const groupSurface = cva({
  base: {
    display: "flex",
    flexDirection: "column",
    padding: "var(--gap-md) 0 0 0",
    overflow: "hidden",
    width: "100%",
    minHeight: "0",
    height: "100%",
  },
});

const tabContainer = cva({
  base: {
    "&::after": {
      position: "absolute",
      bottom: 0,
      display: "block",
      content: "attr(data-title) / ''",
      width: "100%",
      minWidth: "24px",
      height: "3px",
      borderRadius: "var(--borderRadius-full) var(--borderRadius-full) 0 0",
      color: "transparent",
      whiteSpace: "nowrap",
      opacity: 0,
      transform: "scaleX(0)",
      transformOrigin: "center",
      transition: "transform 180ms ease, opacity 180ms ease",
    },
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    height: "3rem",
    paddingBottom: "2px",
    color: "var(--md-sys-color-on-surface-variant)",
  },
  variants: {
    hasIcon: {
      true: {
        height: "4rem",
      },
    },
    type: {
      primary: {
        "&::after": {
          left: "50%",
          width: "max-content",
          minWidth: "0",
          transform: "translateX(-50%) scaleX(var(--indicator-scale, 0))",
        },
      },
      secondary: {
        "&::after": {
          content: "''",
          left: 0,
          width: "100%",
          height: "2px",
          transform: "scaleX(var(--indicator-scale, 0))",
          borderRadius: "unset",
        },
      },
    },
    active: {
      true: {
        "&::after": {
          backgroundColor: "var(--md-sys-color-primary)",
          opacity: 1,
          "--indicator-scale": 1,
        },
        color: "var(--md-sys-color-primary)",
      },
    },
  },
  defaultVariants: {
    type: "primary",
  },
});
