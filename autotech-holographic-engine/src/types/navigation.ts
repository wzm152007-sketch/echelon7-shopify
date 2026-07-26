/**
 * Types for the native-iOS style navigation stack.
 * A stack is an ordered list of routes; push/pop mutate the top.
 */

/** Logical screens the platform can present. */
export type RouteName = 'home' | 'search' | 'garage' | 'part-detail' | 'checkout';

/** A single entry on the navigation stack. */
export interface NavRoute<TParams extends Record<string, unknown> = Record<string, unknown>> {
  /** Unique identifier of this stack entry (stable across re-renders). */
  readonly key: string;
  readonly name: RouteName;
  readonly title: string;
  readonly params: TParams;
  /** Epoch ms the route was pushed — used for ordering / analytics. */
  readonly pushedAt: number;
}

/** Direction of a stack transition, drives the slide animation. */
export type NavDirection = 'push' | 'pop' | 'none';

/** Public surface of the navigation controller consumed by hooks/components. */
export interface NavigationController {
  readonly stack: readonly NavRoute[];
  readonly direction: NavDirection;
  push: (name: RouteName, options?: { title?: string; params?: Record<string, unknown> }) => void;
  pop: () => void;
  popToRoot: () => void;
  replace: (name: RouteName, options?: { title?: string; params?: Record<string, unknown> }) => void;
  canGoBack: () => boolean;
}
