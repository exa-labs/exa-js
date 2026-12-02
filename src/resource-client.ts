import type { Exa } from "./index";
import { QueryParams, RequestScopedClient } from "./request-options";

/** Cursor pagination options every listing accepts. */
export interface PaginationParams {
  /**
   * Cursor for pagination
   */
  cursor?: string;

  /**
   * Maximum number of items per page
   */
  limit?: number;
}

/** Base for the sub-clients whose endpoints share one path prefix. */
export abstract class ResourceClient extends RequestScopedClient {
  protected client: Exa;

  /** Path every endpoint of this client starts with. */
  protected readonly pathPrefix: string;

  constructor(client: Exa, pathPrefix: string) {
    super();
    this.client = client;
    this.pathPrefix = pathPrefix;
  }

  /**
   * Sends a request to `endpoint` under the path prefix, with the request
   * options of this view.
   * @throws ExaError with API error details if the request fails
   */
  protected async request<T = unknown>(
    endpoint: string,
    method: string = "POST",
    data?: object,
    params?: QueryParams,
    headers?: Record<string, string>
  ): Promise<T> {
    const path = `${this.pathPrefix}${endpoint}`;
    if (this.requestOptions) {
      return this.client.request<T>(
        path,
        method,
        data,
        params,
        headers,
        this.requestOptions
      );
    }
    return this.client.request<T>(path, method, data, params, headers);
  }

  /** Builds the query parameters of a listing from its pagination options. */
  protected buildPaginationParams(pagination?: PaginationParams): QueryParams {
    const params: QueryParams = {};
    if (!pagination) return params;
    if (pagination.cursor) params.cursor = pagination.cursor;
    if (pagination.limit) params.limit = pagination.limit;
    return params;
  }
}
