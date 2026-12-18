/**
 * Client for the Monitors API: search monitors and URL monitors
 */
import { Exa } from "..";
import { SearchMonitorsBaseClient } from "./base";
import {
  AnyCreateMonitorResponse,
  AnyMonitor,
  AnyMonitorRun,
  CreateMonitorParams,
  CreateSearchMonitorResponse,
  CreateSearchOnlyMonitorParams,
  CreateUrlMonitorResponse,
  CreateUrlOnlyMonitorParams,
  GetMonitorRunParams,
  ListAnyMonitorRunsResponse,
  ListAnyMonitorsResponse,
  ListedMonitor,
  ListMonitorsParams,
  ListSearchMonitorRunsParams,
  ListSearchMonitorsParams,
  MonitorListType,
  SearchMonitor,
  SearchMonitorRun,
  TriggerSearchMonitorResponse,
  UpdateMonitorParams,
  UpdateSearchOnlyMonitorParams,
  UpdateUrlOnlyMonitorParams,
  UrlMonitor,
} from "./types";
import { type RequestOptions, collectAll } from "../request-options";

/**
 * Client for managing monitor runs.
 *
 * The run type parameter `T` of each method defaults to `SearchMonitorRun`,
 * which keeps existing search monitor code compiling. The SDK does not check
 * it. For a URL monitor's runs pass `UrlMonitorRun`, or `AnyMonitorRun` and
 * check `type`.
 */
export class SearchMonitorRunsClient extends SearchMonitorsBaseClient {
  /**
   * List all runs for a monitor
   * @typeParam T The run type. Defaults to `SearchMonitorRun` and is not checked.
   * @param monitorId The ID of the monitor
   * @param options Pagination options
   * @param requestOptions Per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns The list of monitor runs
   */
  async list<T extends AnyMonitorRun = SearchMonitorRun>(
    monitorId: string,
    options?: ListSearchMonitorRunsParams,
    requestOptions?: RequestOptions
  ): Promise<ListAnyMonitorRunsResponse<T>> {
    const scoped = this.withRequestOptions(requestOptions);
    const params = this.buildPaginationParams(options);
    return scoped.request<ListAnyMonitorRunsResponse<T>>(
      `/${monitorId}/runs`,
      "GET",
      undefined,
      params
    );
  }

  /**
   * Get a specific monitor run. A URL monitor run's results are paged with
   * `limit`, `cursor` and `hasChange`.
   * @typeParam T The run type. Defaults to `SearchMonitorRun` and is not checked.
   * @param monitorId The ID of the monitor
   * @param runId The ID of the run
   * @param options Result paging options, and per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns The monitor run
   */
  async get<T extends AnyMonitorRun = SearchMonitorRun>(
    monitorId: string,
    runId: string,
    options?: GetMonitorRunParams & RequestOptions
  ): Promise<T> {
    const scoped = this.withRequestOptions(options);
    return scoped.request<T>(`/${monitorId}/runs/${runId}`, "GET", undefined, {
      limit: options?.limit,
      cursor: options?.cursor,
      hasChange: options?.hasChange,
    });
  }

  /**
   * Iterate through all runs for a monitor, handling pagination automatically
   * @typeParam T The run type. Defaults to `SearchMonitorRun` and is not checked.
   * @param monitorId The ID of the monitor
   * @param options Pagination options
   * @param requestOptions Per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns Async generator of monitor runs
   */
  async *listAll<T extends AnyMonitorRun = SearchMonitorRun>(
    monitorId: string,
    options?: ListSearchMonitorRunsParams,
    requestOptions?: RequestOptions
  ): AsyncGenerator<T> {
    yield* this.withRequestOptions(requestOptions).paginate(
      options?.cursor,
      (view, cursor) => view.list<T>(monitorId, { ...options, cursor })
    );
  }

  /**
   * Collect all runs for a monitor into an array
   * @typeParam T The run type. Defaults to `SearchMonitorRun` and is not checked.
   * @param monitorId The ID of the monitor
   * @param options Pagination options
   * @param requestOptions Per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns Promise resolving to an array of all monitor runs
   */
  async getAll<T extends AnyMonitorRun = SearchMonitorRun>(
    monitorId: string,
    options?: ListSearchMonitorRunsParams,
    requestOptions?: RequestOptions
  ): Promise<T[]> {
    return collectAll(
      this.withRequestOptions(requestOptions).listAll<T>(monitorId, options)
    );
  }
}

/**
 * Client for managing monitors.
 *
 * `get`, `update` and `delete` take a monitor type parameter `T` that
 * defaults to `SearchMonitor`, which keeps existing search monitor code
 * compiling. The SDK does not check it. For a URL monitor pass `UrlMonitor`,
 * or `AnyMonitor` and check `type`. Listings are typed by their `type`
 * filter.
 */
export class SearchMonitorsClient extends SearchMonitorsBaseClient {
  /**
   * Client for managing monitor runs
   */
  runs: SearchMonitorRunsClient;

  constructor(client: Exa) {
    super(client);
    this.runs = new SearchMonitorRunsClient(client);
  }

  /**
   * Create a monitor. Pass `type: "url"` to create a URL monitor.
   * @param params The monitor creation parameters
   * @param requestOptions Per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns The created monitor with webhookSecret
   */
  create(
    params: CreateSearchOnlyMonitorParams,
    requestOptions?: RequestOptions
  ): Promise<CreateSearchMonitorResponse>;
  create(
    params: CreateUrlOnlyMonitorParams,
    requestOptions?: RequestOptions
  ): Promise<CreateUrlMonitorResponse>;
  create(
    params: CreateMonitorParams,
    requestOptions?: RequestOptions
  ): Promise<AnyCreateMonitorResponse>;
  async create(
    params: CreateMonitorParams,
    requestOptions?: RequestOptions
  ): Promise<AnyCreateMonitorResponse> {
    const scoped = this.withRequestOptions(requestOptions);
    return scoped.request<AnyCreateMonitorResponse>("", "POST", params);
  }

  /**
   * Get a monitor by ID
   * @typeParam T The monitor type. Defaults to `SearchMonitor` and is not checked.
   * @param id The ID of the monitor
   * @param requestOptions Per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns The monitor
   */
  async get<T extends AnyMonitor = SearchMonitor>(
    id: string,
    requestOptions?: RequestOptions
  ): Promise<T> {
    const scoped = this.withRequestOptions(requestOptions);
    return scoped.request<T>(`/${id}`, "GET");
  }

  /**
   * List monitors. Lists search monitors unless `type` is set.
   * @param options Pagination and filtering options
   * @param requestOptions Per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns The list of monitors of the requested type
   */
  list(
    options?: ListSearchMonitorsParams,
    requestOptions?: RequestOptions
  ): Promise<ListAnyMonitorsResponse<SearchMonitor>>;
  list<T extends MonitorListType>(
    options: ListMonitorsParams & { type: T },
    requestOptions?: RequestOptions
  ): Promise<ListAnyMonitorsResponse<ListedMonitor<T>>>;
  list(
    options?: ListMonitorsParams,
    requestOptions?: RequestOptions
  ): Promise<ListAnyMonitorsResponse>;
  async list(
    options?: ListMonitorsParams,
    requestOptions?: RequestOptions
  ): Promise<ListAnyMonitorsResponse> {
    const scoped = this.withRequestOptions(requestOptions);
    const params = this.buildPaginationParams(options);
    return scoped.request<ListAnyMonitorsResponse>(
      "",
      "GET",
      undefined,
      params
    );
  }

  /**
   * Update a monitor. The monitor type cannot be changed.
   * @typeParam T The monitor type. Defaults to `SearchMonitor` for search monitor params, to `UrlMonitor` when `params` sets `url`, `urls` or `instructions`, and to `AnyMonitor` otherwise. It is not checked.
   * @param id The ID of the monitor
   * @param params The update parameters
   * @param requestOptions Per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns The updated monitor
   */
  update<T extends AnyMonitor = SearchMonitor>(
    id: string,
    params: UpdateSearchOnlyMonitorParams,
    requestOptions?: RequestOptions
  ): Promise<T>;
  update<T extends AnyMonitor = UrlMonitor>(
    id: string,
    params: UpdateUrlOnlyMonitorParams &
      ({ url: string } | { urls: string[] } | { instructions: string | null }),
    requestOptions?: RequestOptions
  ): Promise<T>;
  update<T extends AnyMonitor = AnyMonitor>(
    id: string,
    params: UpdateMonitorParams,
    requestOptions?: RequestOptions
  ): Promise<T>;
  async update(
    id: string,
    params: UpdateMonitorParams,
    requestOptions?: RequestOptions
  ): Promise<AnyMonitor> {
    const scoped = this.withRequestOptions(requestOptions);
    return scoped.request<AnyMonitor>(`/${id}`, "PATCH", params);
  }

  /**
   * Delete a monitor
   * @typeParam T The monitor type. Defaults to `SearchMonitor` and is not checked.
   * @param id The ID of the monitor
   * @param requestOptions Per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns The deleted monitor
   */
  async delete<T extends AnyMonitor = SearchMonitor>(
    id: string,
    requestOptions?: RequestOptions
  ): Promise<T> {
    const scoped = this.withRequestOptions(requestOptions);
    return scoped.request<T>(`/${id}`, "DELETE");
  }

  /**
   * Trigger a Search Monitor run immediately
   * @param id The ID of the Search Monitor
   * @param requestOptions Per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns Whether the monitor was triggered
   */
  async trigger(
    id: string,
    requestOptions?: RequestOptions
  ): Promise<TriggerSearchMonitorResponse> {
    const scoped = this.withRequestOptions(requestOptions);
    return scoped.request<TriggerSearchMonitorResponse>(
      `/${id}/trigger`,
      "POST"
    );
  }

  /**
   * Iterate through all monitors, handling pagination automatically. Lists
   * search monitors unless `type` is set.
   * @param options Pagination and filtering options
   * @param requestOptions Per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns Async generator of monitors of the requested type
   */
  listAll(
    options?: ListSearchMonitorsParams,
    requestOptions?: RequestOptions
  ): AsyncGenerator<SearchMonitor>;
  listAll<T extends MonitorListType>(
    options: ListMonitorsParams & { type: T },
    requestOptions?: RequestOptions
  ): AsyncGenerator<ListedMonitor<T>>;
  listAll(
    options?: ListMonitorsParams,
    requestOptions?: RequestOptions
  ): AsyncGenerator<AnyMonitor>;
  async *listAll(
    options?: ListMonitorsParams,
    requestOptions?: RequestOptions
  ): AsyncGenerator<AnyMonitor> {
    yield* this.withRequestOptions(requestOptions).paginate(
      options?.cursor,
      (view, cursor) => view.list({ ...options, cursor })
    );
  }

  /**
   * Collect all monitors into an array. Lists search monitors unless `type`
   * is set.
   * @param options Pagination and filtering options
   * @param requestOptions Per-call request options (`signal`, `timeout`, `body`, `headers`, `query`)
   * @returns Promise resolving to an array of all monitors of the requested type
   */
  getAll(
    options?: ListSearchMonitorsParams,
    requestOptions?: RequestOptions
  ): Promise<SearchMonitor[]>;
  getAll<T extends MonitorListType>(
    options: ListMonitorsParams & { type: T },
    requestOptions?: RequestOptions
  ): Promise<ListedMonitor<T>[]>;
  getAll(
    options?: ListMonitorsParams,
    requestOptions?: RequestOptions
  ): Promise<AnyMonitor[]>;
  async getAll(
    options?: ListMonitorsParams,
    requestOptions?: RequestOptions
  ): Promise<AnyMonitor[]> {
    return collectAll(this.withRequestOptions(requestOptions).listAll(options));
  }
}
