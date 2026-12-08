import { Column, IconButton, Symbol } from "@revolt/ui";
import { JSX, mergeProps, Show, splitProps } from "solid-js";
import { Portal } from "solid-js/web";
import { cva } from "styled-system/css";

type CommonProps = {
  title?: JSX.Element;
  withDivider?: boolean;
  children: JSX.Element;
};

/**
 * Either the flag is omitted/false and the extra props are forbidden,
 * or the flag is true and the extra props are required.
 */
type Flagged<Flag extends string, WhenTrue> =
  | ({ [K in Flag]?: false } & { [K in keyof WhenTrue]?: never })
  | ({ [K in Flag]: true } & WhenTrue);

type CloseButtonProps = Flagged<"withCloseButton", { onClose: () => void }>;
type BackButtonProps = Flagged<"withBackButton", { onBackButton: () => void }>;

type ModalSideSheetProps = CommonProps & {
  variant: "modal";
  type?: "docked" | "detached";
  show: boolean;
  onClose: () => void;
  withCloseButton?: boolean;
} & BackButtonProps;

type StdSideSheetProps = CommonProps & {
  variant: "standard";
} & CloseButtonProps;

type SideSheetProps = ModalSideSheetProps | StdSideSheetProps;

export function SideSheet(props: SideSheetProps) {
  const merged = mergeProps({ variant: "standard" }, props);
  const [local, remote] = splitProps(merged, ["variant"]);

  return (
    <Show
      when={local.variant === "modal"}
      fallback={<SideSheet.Standard {...(remote as StdSideSheetProps)} />}
    >
      <SideSheet.Modal {...(remote as ModalSideSheetProps)} />
    </Show>
  );
}

SideSheet.Modal = (
  props: Omit<ModalSideSheetProps, "variant"> & {
    show: boolean;
    onClose: () => void;
  },
) => (
  <Portal mount={document.getElementById("floating")!}>
    <SideSheet.Scrim show={props.show} onClose={props.onClose}>
      <div
        role="dialog"
        aria-modal="true"
        class={`${Container({ variant: "modal", type: props.type, show: props.show })} md-sidesheet`}
        onClick={(e) => e.stopPropagation()}
      >
        <Column>
          <Show when={props.title}>
            <div class={SideSheetHeader()}>
              <Show when={props.withBackButton}>
                <IconButton
                  onPress={
                    props.withBackButton ? props.onBackButton : undefined
                  }
                >
                  <Symbol>arrow_back</Symbol>
                </IconButton>
              </Show>
              <Show when={props.title}>{props.title}</Show>
              <Show when={props.withCloseButton}>
                <IconButton
                  style={{ "margin-inline-start": "auto" }}
                  onPress={props.withCloseButton ? props.onClose : undefined}
                >
                  <Symbol>close</Symbol>
                </IconButton>
              </Show>
            </div>
          </Show>
          <div class={SideSheetContent()}>{props.children}</div>
        </Column>
      </div>
    </SideSheet.Scrim>
  </Portal>
);

SideSheet.Standard = (props: Omit<StdSideSheetProps, "variant">) => (
  <aside class={`${Container({ variant: "standard" })} md-sidesheet`}>
    <Column minHeight={0}>
      <Show when={props.title}>
        <div class={SideSheetHeader()}>
          <Show when={props.title}>{props.title}</Show>
          <Show when={props.withCloseButton}>
            <IconButton
              style={{ "margin-inline-start": "auto" }}
              onPress={props.withCloseButton ? props.onClose : undefined}
            >
              <Symbol>close</Symbol>
            </IconButton>
          </Show>
        </div>
      </Show>
      <div class={SideSheetContent()}>{props.children}</div>
    </Column>
  </aside>
);

SideSheet.Scrim = (props: {
  show: boolean;
  onClose: () => void;
  children: JSX.Element;
}) => {
  return (
    <div
      class={`${Scrim({ show: props.show })} md-sidesheet-scrim`}
      inert={!props.show}
      // eslint-disable-next-line solid/reactivity
      onClick={props.onClose}
    >
      <div class={ScrimSurface({ show: props.show })}>{props.children}</div>
    </div>
  );
};

const Scrim = cva({
  base: {
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    position: "fixed",
    zIndex: "100", // The scrim doesn't need to be that high on the z axis
    maxHeight: "100%",
    overflow: "hidden",
    paddingTop: "var(--inset-top)",
    paddingInline: "var(--inset-left) var(--inset-right)",
    paddingBottom: "max(var(--inset-bottom), env(keyboard-inset-height, 0px))",

    backgroundColor: "var(--background)",
    transition: "background-color var(--transitions-fast)",
    "--background": "rgba(from var(--md-sys-color-scrim) r g b / 0.32)",
  },
  variants: {
    show: {
      false: {
        pointerEvents: "none",
        backgroundColor: "transparent",
      },
    },
  },
  defaultVariants: {
    show: true,
  },
});

const ScrimSurface = cva({
  base: {
    width: "100%",
    height: "100%",
    display: "grid",
    userSelect: "none",
    gridTemplateColumns: "1fr 400px",
    pointerEvents: "all",
  },
  variants: {
    show: {
      false: {
        pointerEvents: "none",
      },
    },
  },
  defaultVariants: {
    show: true,
  },
});

const Container = cva({
  base: {
    height: "100%",
    width: "100%",
    maxWidth: "400px",
    minHeight: 0,
    gridArea: "1 / 2",
    display: "flex",
    flexDirection: "column",
    color: "var(--md-sys-color-on-surface-variant)",
    paddingInline: "24px",
    "--sidesheet-offset": "100%",
    _rtl: {
      "--sidesheet-offset": "-100%",
    },
    translate: "0",
    _motionSafe: {
      transition: "translate var(--transitions-medium)",
      // Only needed for the first render; later show/hide transitions
      // are driven by the `show` variant below.
      _starting: {
        translate: "var(--sidesheet-offset)",
      },
    },
  },
  variants: {
    variant: {
      modal: {
        backgroundColor: "var(--md-sys-color-surface-container-low)",
        boxShadow: "var(--md-sys-elevation-1)",
      },
      standard: {
        backgroundColor: "var(--md-sys-color-surface)",
        borderInlineStart: "1px solid var(--md-sys-color-outline)",
      },
    },
    type: {
      docked: {},
      detached: {},
    },
    show: {
      false: {},
    },
  },
  compoundVariants: [
    {
      variant: "modal",
      show: false,
      css: {
        translate: "var(--sidesheet-offset)",
      },
    },
    {
      variant: "modal",
      type: "docked",
      css: {
        borderStartStartRadius: "var(--borderRadius-lg)",
        borderEndStartRadius: "var(--borderRadius-lg)",
      },
    },
    {
      variant: "modal",
      type: "detached",
      css: {
        borderRadius: "var(--borderRadius-lg)",
        height: "calc(100% - 2rem)",
        translate: "-2rem",
        margin: "1rem",
      },
    },
  ],
  defaultVariants: {
    variant: "standard",
    type: "docked",
    show: true,
  },
});

const SideSheetHeader = cva({
  base: {
    height: "4.75rem",
    width: "100%",
    display: "flex",
    gap: "0.75rem",
    alignItems: "center",
    flexShrink: 0,
  },
});

const SideSheetContent = cva({
  base: {
    overflowY: "auto",
    minHeight: "0",
    scrollbarWidth: "none",
  },
});
