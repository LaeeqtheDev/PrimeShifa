/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as adminAuth from "../adminAuth.js";
import type * as adminData from "../adminData.js";
import type * as adminSession from "../adminSession.js";
import type * as bookings from "../bookings.js";
import type * as http from "../http.js";
import type * as notify from "../notify.js";
import type * as push from "../push.js";
import type * as pushData from "../pushData.js";
import type * as shared from "../shared.js";
import type * as staff from "../staff.js";
import type * as staffAccess from "../staffAccess.js";
import type * as staffRules from "../staffRules.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  adminAuth: typeof adminAuth;
  adminData: typeof adminData;
  adminSession: typeof adminSession;
  bookings: typeof bookings;
  http: typeof http;
  notify: typeof notify;
  push: typeof push;
  pushData: typeof pushData;
  shared: typeof shared;
  staff: typeof staff;
  staffAccess: typeof staffAccess;
  staffRules: typeof staffRules;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
