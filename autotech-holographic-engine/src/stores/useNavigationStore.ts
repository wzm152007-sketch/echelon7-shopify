import { create } from 'zustand';
import type { NavDirection, NavRoute, RouteName } from '@/types/navigation';
import { uid } from '@/lib/utils';

/**
 * Native-iOS style navigation stack store. Screens are pushed/popped as a LIFO
 * stack; `direction` records the last transition so the view layer can pick the
 * correct slide animation (push = slide-in-from-right, pop = slide-out).
 */
interface NavigationStore {
  stack: NavRoute[];
  direction: NavDirection;

  push: (name: RouteName, options?: { title?: string; params?: Record<string, unknown> }) => void;
  pop: () => void;
  popToRoot: () => void;
  replace: (name: RouteName, options?: { title?: string; params?: Record<string, unknown> }) => void;
  canGoBack: () => boolean;
}

const DEFAULT_TITLES: Record<RouteName, string> = {
  home: 'Accueil',
  search: 'Recherche',
  garage: 'Garage 3D',
  'part-detail': 'Pièce',
  checkout: 'Panier',
};

function makeRoute(
  name: RouteName,
  options?: { title?: string; params?: Record<string, unknown> },
): NavRoute {
  return {
    key: uid('route'),
    name,
    title: options?.title ?? DEFAULT_TITLES[name],
    params: options?.params ?? {},
    pushedAt: Date.now(),
  };
}

const ROOT_ROUTE = makeRoute('home');

export const useNavigationStore = create<NavigationStore>((set, get) => ({
  stack: [ROOT_ROUTE],
  direction: 'none',

  push: (name, options) =>
    set((s) => ({ stack: [...s.stack, makeRoute(name, options)], direction: 'push' })),

  pop: () =>
    set((s) => {
      if (s.stack.length <= 1) return { direction: 'none' };
      return { stack: s.stack.slice(0, -1), direction: 'pop' };
    }),

  popToRoot: () =>
    set((s) => (s.stack.length <= 1 ? { direction: 'none' } : { stack: [s.stack[0]!], direction: 'pop' })),

  replace: (name, options) =>
    set((s) => ({
      stack: [...s.stack.slice(0, -1), makeRoute(name, options)],
      direction: 'none',
    })),

  canGoBack: () => get().stack.length > 1,
}));
