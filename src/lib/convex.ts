import { ConvexReactClient } from 'convex/react';
import { anyApi } from 'convex/server';

/**
 * Set by `npx convex dev` (in .env.local) or in your host's environment variables.
 * Without it the site still works: the booking form falls back to opening WhatsApp.
 */
const url = import.meta.env.VITE_CONVEX_URL as string | undefined;

export const convexClient = url ? new ConvexReactClient(url) : null;
export const api = anyApi;
