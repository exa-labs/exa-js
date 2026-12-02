/**
 * Base client for the Exa Agent API.
 */

import { Exa } from "../index";
import { QueryParams, streamRequestOptions } from "../request-options";
import { ResourceClient } from "../resource-client";

type RequestBody = Record<string, unknown>;

export class AgentBaseClient extends ResourceClient {
  constructor(client: Exa) {
    super(client, "/agent/runs");
  }

  /**
   * Opens a streamed response. `timeout` covers the wait for the stream to
   * start; the caller's `signal` can cancel it at any point.
   */
  protected async rawRequest(
    endpoint: string,
    method: string = "POST",
    data?: RequestBody,
    params?: QueryParams,
    headers?: Record<string, string>
  ): Promise<Response> {
    const path = `${this.pathPrefix}${endpoint}`;
    const transport = streamRequestOptions(this.client, this.requestOptions);
    if (transport) {
      return this.client.rawRequest(
        path,
        method,
        data,
        params,
        headers,
        transport
      );
    }
    return this.client.rawRequest(path, method, data, params, headers);
  }
}
