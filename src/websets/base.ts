/**
 * Base client for Websets API
 */
import { Exa } from "../index";
import { ResourceClient } from "../resource-client";

export type { PaginationParams } from "../resource-client";

/**
 * Base client class for all Websets-related API clients
 */
export class WebsetsBaseClient extends ResourceClient {
  /**
   * Initialize a new Websets base client
   * @param client The Exa client instance
   */
  constructor(client: Exa) {
    super(client, "/websets");
  }
}
