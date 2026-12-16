export const ROUTES = {
  create: '/create',
  bulk: '/bulk',
  autopost: '/auto-posting',
  posts: '/my-posts',
  brand: '/brand-settings',
  settings: '/settings',
};

export const PATH_TO_TAB = {
  '/': 'create',
  '/create': 'create',
  '/bulk': 'bulk',
  '/auto-posting': 'autopost',
  '/my-posts': 'posts',
  '/brand-settings': 'brand',
  '/settings': 'settings',
};

export function resolveTabFromPathname(pathname = '/') {
  const normalized = (pathname || '/').replace(/\/+$/, '') || '/';
  return PATH_TO_TAB[normalized] || 'not_found';
}

export function getPathForTab(tabId) {
  return ROUTES[tabId] || ROUTES.create;
}

