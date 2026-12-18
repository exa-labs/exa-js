import { z } from "zod/v3";
import type {
  ContentsOptions,
  RegularSearchOptions,
  SearchResponse,
  Status,
} from "../index";

// Search responses can carry `notices`: notes about how the results were
// produced, written for a model. The search tool's text leads with one
// `Note: <message>` line per notice, then a blank line, then the results: the
// format agent evals measured. A response without notices formats exactly as
// before. `warnings` describe the request, not the results, so the tool leaves
// them out of its text.
import type { Exa } from "../index";
import { zodToJsonSchema } from "../zod-utils";

export type ToolJsonSchema = {
  type: "object";
  properties?: Record<string, unknown>;
  required?: string[];
  additionalProperties?: boolean;
  [key: string]: unknown;
};

export type ToolDefinition = {
  name: string;
  description: string;
  parameters?: ToolJsonSchema;
  input_schema?: ToolJsonSchema;
  strict?: boolean;
};

export type ExaToolSpec<Args = unknown, Result = unknown> = {
  name: string;
  description: string;
  inputSchema: z.ZodType<Args>;
  jsonSchema: ToolJsonSchema;
  execute(args: Args): Promise<Result>;
  format(result: Result): string;
  definition: ToolDefinition;
  run(args: unknown): Promise<string>;
};

export type WebSearchToolConfig = RegularSearchOptions & {
  /**
   * Tool name shown to the model. Defaults to `"web_search"`. Set a custom
   * name to avoid collisions, e.g. with Anthropic's built-in `web_search`
   * server tool, or to register multiple differently-configured search tools.
   */
  name?: string;
  /** Tool description shown to the model. */
  description?: string;
};

export type GetContentsToolConfig = ContentsOptions & {
  /**
   * Tool name shown to the model. Defaults to `"get_contents"`. Set a custom
   * name to avoid collisions, or to register multiple differently-configured
   * contents tools.
   */
  name?: string;
  /** Tool description shown to the model. */
  description?: string;
};

export type ToolNamespace = {
  webSearch(config?: WebSearchToolConfig): WebSearchTool;
  getContents(config?: GetContentsToolConfig): GetContentsTool;
};

type SearchArgs = { query: string; objective?: string };
type GetContentsArgs = { urls: string[] };
type FormattableResult = {
  title?: string | null;
  url?: string;
  publishedDate?: string;
  author?: string;
  highlights?: string[];
  text?: string;
  summary?: string;
};

export type WebSearchTool = ExaToolSpec<
  SearchArgs,
  SearchResponse<ContentsOptions>
>;

export type GetContentsTool = ExaToolSpec<
  GetContentsArgs,
  SearchResponse<ContentsOptions>
>;

export const DEFAULT_WEB_SEARCH_TOOL_DESCRIPTION =
  "Search the web for up-to-date, relevant information. Describe the ideal page rather than listing keywords.";

export const DEFAULT_GET_CONTENTS_TOOL_DESCRIPTION =
  "Read the full contents of web pages you already have URLs for, such as pages returned by a search or mentioned by the user.";

/** Model-facing description of the `objective` search tool parameter. */
export const SEARCH_OBJECTIVE_TOOL_DESCRIPTION =
  "Goal for this search turn; say which documents should rank first, which should be excluded, and what specific facts or figures to pull from them.";

const MAX_OBJECTIVE_LENGTH = 4096;

function formatResults(
  response: SearchResponse<ContentsOptions>,
  emptyMessage: string
): string {
  const formatted = (response.results as FormattableResult[])
    .map((result) => {
      const lines = [
        `Title: ${result.title || "N/A"}`,
        `URL: ${result.url || "N/A"}`,
        `Published: ${result.publishedDate || "N/A"}`,
        `Author: ${result.author || "N/A"}`,
      ];
      if (result.summary) {
        lines.push(`Summary: ${result.summary}`);
      }
      if (result.highlights && result.highlights.length > 0) {
        lines.push(`Highlights:\n${result.highlights.join("\n")}`);
      } else if (result.text) {
        lines.push(`Text: ${result.text}`);
      }
      return lines.join("\n");
    })
    .join("\n\n---\n\n");
  return formatted || emptyMessage;
}

/** One `Note: <message>` line per notice on a search response. */
function formatSearchNotices(
  response: SearchResponse<ContentsOptions>
): string[] {
  return (response.notices ?? [])
    .filter((notice) => typeof notice?.message === "string")
    .map((notice) => `Note: ${notice.message}`);
}

function formatSearchResponse(
  response: SearchResponse<ContentsOptions>
): string {
  const text = formatResults(response, "No search results found.");
  const notes = formatSearchNotices(response);
  return notes.length === 0 ? text : `${notes.join("\n")}\n\n${text}`;
}

const NOT_FOUND =
  "Exa could not retrieve the page at this URL. Do not retry it; search for another URL or source.";
const TIMED_OUT =
  "Fetching the page timed out. One retry may work; otherwise use another source.";
const BLOCKED =
  "Exa could not fetch this page: the site blocked or restricted access, or the fetch was stopped. Retrying will not help; use another source.";
const LOGIN =
  "This page needs a login. Retrying will not help; use another source.";
const RATE_LIMITED =
  "The site is limiting requests. Retrying now will not help; try again later or use another source.";
const UNREADABLE =
  "Exa could not get readable text from this page, as happens with search pages, app pages and videos. Use a different URL for this content.";
const BROKEN_SITE =
  "The site's redirects or security certificate are broken. Retrying will not help; use another URL or source.";
const UNREACHABLE =
  "The site could not be reached or returned a server error. One retry may work; otherwise use another source.";

/**
 * What a failed page read means for the model's next step, by error tag.
 * Without it a model reads a missing page, a blocked one and a slow one the
 * same way, and retries or gives up at random.
 */
function contentsErrorMeaning(tag: string): string | undefined {
  const code = /^CRAWL_HTTP_(\d{3})$/.exec(tag)?.[1];
  if (code !== undefined) {
    const status = Number(code);
    if (status === 404 || status === 410) return NOT_FOUND;
    if (status === 408) return TIMED_OUT;
    if (status === 401) return LOGIN;
    if (status === 403) return BLOCKED;
    if (status === 429) return RATE_LIMITED;
    if (status >= 500) return UNREACHABLE;
    return undefined;
  }
  switch (tag) {
    case "CRAWL_NOT_FOUND":
    case "ENTITY_NOT_FOUND":
      return NOT_FOUND;
    case "CRAWL_TIMEOUT":
    case "CRAWL_LIVECRAWL_TIMEOUT":
      return TIMED_OUT;
    case "SOURCE_NOT_AVAILABLE":
    case "CRAWL_MODERATED_SEXUAL":
    case "CRAWL_MODERATED_GAMBLING":
      return BLOCKED;
    case "CRAWL_EMPTY_CONTENT":
    case "CRAWL_UNEXPECTED_CONTENT_TYPE":
    case "CRAWL_HTML_TOO_LARGE":
    case "CRAWL_RESPONSE_CONVERSION_ERROR":
      return UNREADABLE;
    case "CRAWL_SSL_ERROR":
    case "CRAWL_REDIRECT_LOOP":
      return BROKEN_SITE;
    case "CRAWL_NETWORK_ERROR":
      return UNREACHABLE;
    default:
      return undefined;
  }
}

/** One `Error fetching <url>: <tag>` line per URL the contents call could not read. */
function formatContentsErrors(
  response: SearchResponse<ContentsOptions>
): string[] {
  return (response.statuses ?? [])
    .filter((status: Status) => status?.status === "error")
    .map((status: Status) => {
      // Without a tag, show the HTTP status and read its meaning from it.
      const code = status.error?.httpStatusCode;
      const tag =
        status.error?.tag ??
        (typeof code === "number" ? `HTTP ${code}` : "UNKNOWN_ERROR");
      const meaning = status.error?.tag
        ? contentsErrorMeaning(status.error.tag)
        : typeof code === "number"
          ? contentsErrorMeaning(`CRAWL_HTTP_${code}`)
          : undefined;
      return meaning
        ? `Error fetching ${status.id}: ${tag}. ${meaning}`
        : `Error fetching ${status.id}: ${tag}`;
    });
}

function formatContentsResponse(
  response: SearchResponse<ContentsOptions>
): string {
  const errors = formatContentsErrors(response);
  if (errors.length === 0) {
    return formatResults(response, "No contents found.");
  }
  const text = formatResults(response, "");
  return text ? `${text}\n\n${errors.join("\n")}` : errors.join("\n");
}

function registerTool<T extends ExaToolSpec>(
  registry: ToolRegistry,
  tool: T
): T {
  registry.register(tool);
  return tool;
}

function createTool<TArgs, TResult>(
  registry: ToolRegistry,
  params: {
    name: string;
    description: string;
    inputSchema: z.ZodType<TArgs>;
    jsonSchema: ToolJsonSchema;
    execute(args: TArgs): Promise<TResult>;
    format(result: TResult): string;
    definition: ToolDefinition;
  }
): ExaToolSpec<TArgs, TResult> {
  const tool: ExaToolSpec<TArgs, TResult> = {
    name: params.name,
    description: params.description,
    inputSchema: params.inputSchema,
    jsonSchema: params.jsonSchema,
    execute: params.execute,
    format: params.format,
    definition: params.definition,
    async run(args: unknown): Promise<string> {
      try {
        const parsed = params.inputSchema.parse(args);
        const result = await params.execute(parsed);
        return params.format(result);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        return `Error: ${message}`;
      }
    },
  };
  return registerTool(registry, tool);
}

/**
 * Optional when parsing, but listed in the JSON schema's `required` so models
 * fill it in on every call. `zod-to-json-schema` decides `required` from
 * `isOptional()`.
 */
class AdvertisedRequiredOptional<
  T extends z.ZodTypeAny,
> extends z.ZodOptional<T> {
  isOptional(): boolean {
    return false;
  }
}

function advertisedRequired<T extends z.ZodTypeAny>(
  inner: T
): AdvertisedRequiredOptional<T> {
  return new AdvertisedRequiredOptional({
    innerType: inner,
    typeName: z.ZodFirstPartyTypeKind.ZodOptional,
  });
}

/** Create a `web_search` tool. Defaults to `type: "auto"` and highlights. */
export function createWebSearchTool(
  exa: Exa,
  registry: ToolRegistry,
  config: WebSearchToolConfig = {}
): WebSearchTool {
  const {
    name = "web_search",
    description = DEFAULT_WEB_SEARCH_TOOL_DESCRIPTION,
    ...searchOptions
  } = config;
  const inputSchema = z.object({
    query: z
      .string()
      .describe(
        "Natural language search query. Should be a semantically rich description of the ideal page, not just keywords."
      ),
    // Length limits are validated but not advertised: strict tool use on some
    // providers rejects `minLength`/`maxLength` in the schema.
    objective: advertisedRequired(
      z
        .string()
        .trim()
        .refine((value) => value.length > 0, "objective must not be empty")
        .refine(
          (value) => value.length <= MAX_OBJECTIVE_LENGTH,
          `objective must be at most ${MAX_OBJECTIVE_LENGTH} characters`
        )
    ).describe(SEARCH_OBJECTIVE_TOOL_DESCRIPTION),
  });
  const jsonSchema = zodToJsonSchema(inputSchema) as ToolJsonSchema;
  delete jsonSchema.$schema;

  return createTool(registry, {
    name,
    description,
    inputSchema,
    jsonSchema,
    definition: {
      name,
      description,
      parameters: jsonSchema,
    },
    execute: ({ query, objective }) => {
      const options = {
        type: "auto",
        numResults: 10,
        contents: { highlights: true },
        ...searchOptions,
        ...(objective !== undefined && { objective }),
      } as RegularSearchOptions;
      return exa.search(query, options) as Promise<
        SearchResponse<ContentsOptions>
      >;
    },
    format: formatSearchResponse,
  }) as WebSearchTool;
}

/**
 * Create a `get_contents` tool that reads pages the model already has URLs for.
 * Inherits `exa.getContents` defaults, which return page text when no content
 * option is configured.
 */
export function createGetContentsTool(
  exa: Exa,
  registry: ToolRegistry,
  config: GetContentsToolConfig = {}
): GetContentsTool {
  const {
    name = "get_contents",
    description = DEFAULT_GET_CONTENTS_TOOL_DESCRIPTION,
    ...contentsOptions
  } = config;
  const inputSchema = z.object({
    urls: z
      .array(z.string())
      .describe(
        "Absolute URLs of the pages to read, including the scheme. Pass several URLs to read them in a single call."
      ),
  });
  const jsonSchema = zodToJsonSchema(inputSchema) as ToolJsonSchema;
  delete jsonSchema.$schema;

  return createTool(registry, {
    name,
    description,
    inputSchema,
    jsonSchema,
    definition: {
      name,
      description,
      parameters: jsonSchema,
    },
    execute: ({ urls }) =>
      exa.getContents(urls, contentsOptions) as Promise<
        SearchResponse<ContentsOptions>
      >,
    format: formatContentsResponse,
  }) as GetContentsTool;
}

/** What running a tool call needs: a tool's name and its runner. */
export type RunnableTool = Pick<ExaToolSpec, "name" | "run">;

export class ToolRegistry {
  private readonly registry = new Map<string, RunnableTool>();

  register(tool: ExaToolSpec): void {
    this.registry.set(tool.name, tool);
  }

  resolve(tools?: readonly RunnableTool[]): Map<string, RunnableTool> {
    return tools
      ? new Map(tools.map((tool) => [tool.name, tool]))
      : new Map(this.registry);
  }
}

export function getTool(
  tools: Map<string, RunnableTool>,
  name: string
): RunnableTool | undefined {
  return tools.get(name);
}

export function unknownToolError(name: string): string {
  return `Error: unknown tool "${name}"`;
}
