/**
 * Base client for Search Monitors API
 */
import { Exa } from "../index";
import { QueryParams } from "../request-options";
import { ResourceClient } from "../resource-client";
import { ListSearchMonitorsParams, ListSearchMonitorRunsParams } from "./types";

export class SearchMonitorsBaseClient extends ResourceClient {
  constructor(client: Exa) {
    super(client, "/monitors");
  }

  protected buildPaginationParams(
    pagination?: ListSearchMonitorsParams | ListSearchMonitorRunsParams
  ): QueryParams {
    const params = super.buildPaginationParams(pagination);
    if (pagination && "status" in pagination && pagination.status)
      params.status = pagination.status;
    return params;
  }
}
