import { createContext, splitProps, useContext } from "solid-js";

/**
 * Stable attributes for targeting elements from custom CSS
 *
 * Every hooked element carries both `data-component` and `data-part`, the root
 * of a component using `data-part="root"`, e.g.
 * `[data-component="channel-header"][data-part="title"]`.
 * `data-action` names what an interactive part does.
 */
export type SelectorHookProps = {
  "data-component"?: string;
  "data-part"?: string;
  "data-action"?: string;
};

/**
 * Keys of {@link SelectorHookProps}, for use with splitProps
 */
export const SELECTOR_HOOK_KEYS: (keyof SelectorHookProps)[] = [
  "data-component",
  "data-part",
  "data-action",
];

const SelectorHookScope = createContext<string>();

/**
 * Provides the data-component that parts of shared components (such as
 * Avatar) are reported under, e.g. `<HookScope value="server-list">`
 */
export const HookScope = SelectorHookScope.Provider;

/**
 * Get a function producing selector hook attributes for a part of a shared
 * component, scoped to the nearest {@link HookScope}
 *
 * Outside of a scope, parts emit no attributes.
 * @returns part(name) for spreading onto an element
 */
export function usePart() {
  const scope = useContext(SelectorHookScope);

  return (part: string): SelectorHookProps =>
    scope ? { "data-component": scope, "data-part": part } : {};
}

/**
 * Split the data-* props a caller passed from the rest, so a shared component
 * can put them on an element of its choosing
 * @returns [data-* props, everything else]
 */
export function splitDataProps<T extends object>(
  props: T,
): [data: object, others: T] {
  const keys = Object.keys(props).filter((key) => key.startsWith("data-"));
  const [data, others] = splitProps(props, keys as (keyof T)[]);
  return [data, others as T];
}

/**
 * Prefix data-* props with `attr:`, as Solid would otherwise set them on custom
 * elements (such as mdui-list-item) as properties, which CSS can't see
 */
export function customElementHooks(data: object) {
  const attributes: Record<`attr:${string}`, string | undefined> = {};
  for (const key of Object.keys(data)) {
    // Getters keep the values reactive
    Object.defineProperty(attributes, `attr:${key}`, {
      enumerable: true,
      get: () => data[key as keyof typeof data],
    });
  }
  return attributes;
}
