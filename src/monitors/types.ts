/**
 * Types for the Monitors API: search monitors and URL monitors
 */

import type { ContentsOptions } from "../index";

// --- Enums / Literal types ---

export type KnownMonitorType = "search" | "url";

/**
 * Monitor type. `search` monitors run an Exa search and `url` monitors check
 * web pages for changes. A value not in `KnownMonitorType` is kept as a
 * string.
 */
export type MonitorType = KnownMonitorType | (string & {});

export type KnownSearchMonitorStatus = "active" | "paused" | "disabled";

/**
 * Search Monitor status. A value not in `KnownSearchMonitorStatus` is kept as
 * a string.
 */
export type SearchMonitorStatus = KnownSearchMonitorStatus | (string & {});

export type KnownSearchMonitorRunStatus =
  | "pending"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

/**
 * Search Monitor run status. A value not in `KnownSearchMonitorRunStatus` is
 * kept as a string.
 */
export type SearchMonitorRunStatus =
  | KnownSearchMonitorRunStatus
  | (string & {});

export type KnownSearchMonitorRunFailReason =
  | "api_key_invalid"
  | "insufficient_credits"
  | "invalid_params"
  | "rate_limited"
  | "source_not_available"
  | "forbidden"
  | "search_unavailable"
  | "search_failed"
  | "internal_error";

/**
 * Why a monitor run failed. A value not in `KnownSearchMonitorRunFailReason`
 * is kept as a string.
 */
export type SearchMonitorRunFailReason =
  | KnownSearchMonitorRunFailReason
  | (string & {});

export type KnownSearchMonitorWebhookEvent =
  | "monitor.created"
  | "monitor.updated"
  | "monitor.deleted"
  | "monitor.run.created"
  | "monitor.run.completed";

/**
 * Search Monitor webhook event. A value not in
 * `KnownSearchMonitorWebhookEvent` is kept as a string.
 */
export type SearchMonitorWebhookEvent =
  | KnownSearchMonitorWebhookEvent
  | (string & {});

// --- Nested types ---

export interface SearchMonitorSearch {
  query: string;
  numResults?: number;
  includeDomains?: string[];
  excludeDomains?: string[];
  contents?: ContentsOptions;
}

export interface SearchMonitorTrigger {
  /** The trigger type. A value not listed is kept as a string. */
  type: "interval" | (string & {});
  period: string;
}

export interface SearchMonitorWebhook {
  url: string;
  events?: SearchMonitorWebhookEvent[];
}

export interface GroundingCitation {
  url: string;
  title: string;
}

export interface GroundingEntry {
  field: string;
  citations: GroundingCitation[];
  /** A value not listed is kept as a string. */
  confidence: "low" | "medium" | "high" | (string & {});
}

export interface SearchMonitorRunOutput {
  results?: Record<string, unknown>[] | null;
  /**
   * Synthesized output. Text for a text `outputSchema`, otherwise JSON matching
   * the schema.
   */
  content?:
    | string
    | number
    | boolean
    | Record<string, unknown>
    | unknown[]
    | null;
  grounding?: GroundingEntry[] | null;
}

export interface UrlChangePageError {
  tag: string;
}

interface UrlChangePageFields {
  url: string;
  /** HTTP response status. Null when the fetch does not provide one. */
  statusCode: number | null;
  /**
   * When this page copy was fetched. Null when the fetch failed without
   * returning a copy.
   */
  fetchedAt: string | null;
  /**
   * When the baseline copy compared against was fetched. Null on the first
   * check.
   */
  previousFetchedAt: string | null;
}

/**
 * The result of checking one page. Check `hasChange` before reading
 * `content` and `diff`, which only a changed page has. An unchanged page
 * carries `error` when the check failed.
 */
export type UrlChangePage =
  | (UrlChangePageFields & {
      hasChange: false;
      error?: UrlChangePageError;
    })
  | (UrlChangePageFields & {
      hasChange: true;
      /** Text, or JSON matching the monitor's `outputSchema`. */
      content: string | Record<string, unknown>;
      diff: string;
    });

/**
 * URL monitor run results, in the order of the monitor's URLs. Pass
 * `nextCursor` to `runs.get` for the same run to read more results.
 */
export interface UrlChangeOutput {
  results: UrlChangePage[];
  hasMore: boolean;
  nextCursor: string | null;
}

// --- Main resource types ---

export interface SearchMonitor {
  id: string;
  type?: "search";
  name: string | null;
  status: SearchMonitorStatus;
  search: SearchMonitorSearch;
  trigger: SearchMonitorTrigger | null;
  outputSchema: Record<string, unknown> | null;
  metadata: Record<string, string> | null;
  webhook: SearchMonitorWebhook;
  nextRunAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSearchMonitorResponse extends SearchMonitor {
  webhookSecret: string;
}

/** A monitor that checks web pages for changes. It has `url` or `urls`. */
export interface UrlMonitor
  extends Omit<SearchMonitor, "type" | "search" | "outputSchema"> {
  type: "url";
  /** The HTTP or HTTPS URL to check. */
  url?: string;
  /** The pages to check, in response order. */
  urls?: string[];
  /** Only changes that satisfy these instructions are reported. */
  instructions?: string;
  outputSchema?: Record<string, unknown> | null;
}

export interface CreateUrlMonitorResponse extends UrlMonitor {
  webhookSecret: string;
}

/** A search monitor or a URL monitor. Narrow it with `type === "url"`. */
export type AnyMonitor = SearchMonitor | UrlMonitor;

export type AnyCreateMonitorResponse =
  | CreateSearchMonitorResponse
  | CreateUrlMonitorResponse;

export interface SearchMonitorRun {
  id: string;
  monitorId: string;
  type?: "search";
  status: SearchMonitorRunStatus;
  output: SearchMonitorRunOutput | null;
  failReason: SearchMonitorRunFailReason | null;
  startedAt: string | null;
  completedAt: string | null;
  failedAt: string | null;
  cancelledAt: string | null;
  durationMs: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface UrlMonitorRun
  extends Omit<SearchMonitorRun, "type" | "output"> {
  type: "url";
  output: UrlChangeOutput | null;
}

/** A search monitor run or a URL monitor run. Narrow it with `type === "url"`. */
export type AnyMonitorRun = SearchMonitorRun | UrlMonitorRun;

// --- Request params ---

export interface CreateSearchMonitorParams {
  type?: "search";
  name?: string;
  search: SearchMonitorSearch;
  trigger?: SearchMonitorTrigger;
  outputSchema?: Record<string, unknown>;
  metadata?: Record<string, string>;
  webhook: SearchMonitorWebhook;
}

export interface UpdateSearchMonitorParams {
  name?: string | null;
  status?: SearchMonitorStatus;
  search?: SearchMonitorSearch;
  trigger?: SearchMonitorTrigger | null;
  outputSchema?: Record<string, unknown> | null;
  metadata?: Record<string, string> | null;
  webhook?: SearchMonitorWebhook;
}

interface CreateUrlMonitorFields {
  type: "url";
  name?: string;
  /**
   * Only report changes that satisfy these instructions. Omit to report any
   * text change. Up to 4096 characters.
   */
  instructions?: string;
  outputSchema?: Record<string, unknown>;
  trigger?: SearchMonitorTrigger;
  metadata?: Record<string, string>;
  webhook: SearchMonitorWebhook;
}

/**
 * Creates a URL monitor. Send `url` for one page or `urls` for up to 100
 * unique pages, not both.
 */
export type CreateUrlMonitorParams = CreateUrlMonitorFields &
  ({ url: string; urls?: never } | { urls: string[]; url?: never });

/** Search monitor creation parameters that refuse URL monitor fields. */
export type CreateSearchOnlyMonitorParams = CreateSearchMonitorParams & {
  url?: never;
  urls?: never;
  instructions?: never;
};

/** URL monitor creation parameters that refuse search monitor fields. */
export type CreateUrlOnlyMonitorParams = CreateUrlMonitorParams & {
  search?: never;
};

export type CreateMonitorParams =
  | CreateSearchOnlyMonitorParams
  | CreateUrlOnlyMonitorParams;

interface UpdateUrlMonitorFields {
  /**
   * Changing the instructions starts a new baseline. Set to null to clear
   * them.
   */
  instructions?: string | null;
  name?: string;
  status?: SearchMonitorStatus;
  trigger?: SearchMonitorTrigger | null;
  outputSchema?: Record<string, unknown> | null;
  metadata?: Record<string, string> | null;
  webhook?: Partial<SearchMonitorWebhook>;
}

/**
 * Updates a URL monitor. Send `url` or `urls`, not both. The monitor type
 * cannot be changed.
 */
export type UpdateUrlMonitorParams = UpdateUrlMonitorFields &
  ({ url?: string; urls?: never } | { urls?: string[]; url?: never });

/** Search monitor update parameters that refuse URL monitor fields. */
export type UpdateSearchOnlyMonitorParams = UpdateSearchMonitorParams & {
  url?: never;
  urls?: never;
  instructions?: never;
};

/** URL monitor update parameters that refuse search monitor fields. */
export type UpdateUrlOnlyMonitorParams = UpdateUrlMonitorParams & {
  search?: never;
};

export type UpdateMonitorParams =
  | UpdateSearchOnlyMonitorParams
  | UpdateUrlOnlyMonitorParams;

export interface ListSearchMonitorsParams {
  cursor?: string;
  limit?: number;
  status?: SearchMonitorStatus;
  type?: "search";
}

/** The `type` filter of a monitor listing: a monitor type, or `all`. */
export type MonitorListType = KnownMonitorType | "all";

export interface ListMonitorsParams
  extends Omit<ListSearchMonitorsParams, "type"> {
  /**
   * Which monitors to list. Defaults to `search`. Pass `url` for URL monitors
   * or `all` for both.
   */
  type?: MonitorListType;
}

/** The monitors a listing with the `type` filter `T` returns. */
export type ListedMonitor<T extends MonitorListType> = T extends "search"
  ? SearchMonitor
  : T extends "url"
    ? UrlMonitor
    : AnyMonitor;

export interface ListSearchMonitorRunsParams {
  cursor?: string;
  limit?: number;
}

/** Pages through a URL monitor run's results. Search monitor runs ignore them. */
export interface GetMonitorRunParams {
  /** Maximum number of results to return, from 1 to 100. Defaults to 25. */
  limit?: number;
  /** The `nextCursor` from the same run and `hasChange` filter. */
  cursor?: string;
  /**
   * Set to true for changed pages only, or false for unchanged and failed
   * pages. Omit to return all results.
   */
  hasChange?: boolean;
}

// --- Response types ---

export interface ListSearchMonitorsResponse {
  data: SearchMonitor[];
  hasMore: boolean;
  nextCursor: string | null;
}

export interface ListAnyMonitorsResponse<T extends AnyMonitor = AnyMonitor> {
  data: T[];
  hasMore: boolean;
  nextCursor: string | null;
}

export interface ListSearchMonitorRunsResponse {
  data: SearchMonitorRun[];
  hasMore: boolean;
  nextCursor: string | null;
}

export interface ListAnyMonitorRunsResponse<
  T extends AnyMonitorRun = AnyMonitorRun,
> {
  data: T[];
  hasMore: boolean;
  nextCursor: string | null;
}

export interface TriggerSearchMonitorResponse {
  triggered: boolean;
}
