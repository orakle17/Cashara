/**
 * The cache where the service worker (public/sw.js) keeps the last Home and Report pages, so
 * they can be shown without a connection. Must match the name in public/sw.js. It is deleted
 * on sign-out.
 */
export const SAVED_PAGES_CACHE = "cashara-saved-pages";
