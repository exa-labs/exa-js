/**
 * Base client for Search Monitors API
 */
import { Exa } from "../index";
import { QueryParams } from "../request-options";
import { ResourceClient } from "../resource-client";
import { ListMonitorsParams, ListSearchMonitorRunsParams } from "./types";

export class SearchMonitorsBaseClient extends ResourceClient {
  constructor(client: Exa) {
    super(client, "/monitors");
  }

  protected buildPaginationParams(
    pagination?: ListMonitorsParams | ListSearchMonitorRunsParams
  ): QueryParams {
    const params = super.buildPaginationParams(pagination);
    if (pagination && "status" in pagination && pagination.status)
      params.status = pagination.status;
    if (pagination && "type" in pagination && pagination.type)
      params.type = pagination.type;
    return params;
  }
}
