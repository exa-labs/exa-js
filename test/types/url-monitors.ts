/**
 * Compile-time checks for monitor parameters and result types. A URL monitor
 * takes `url` or `urls`, never both, and creation needs one of them. A
 * create or update refuses fields of the other monitor type. Listings are
 * typed by their `type` filter, and the other methods default to search
 * monitor types so existing code keeps compiling. Nothing here runs;
 * `npm run typecheck` fails if an expected error disappears. Each
 * `@ts-expect-error` call has a compiling sibling that differs only in the
 * refused field.
 */
import { expectTypeOf } from "vitest";
import type Exa from "../../src";
import type {
  AnyMonitor,
  ListMonitorsParams,
  ListSearchMonitorsParams,
  SearchMonitor,
  SearchMonitorRun,
  UpdateUrlMonitorParams,
  UrlMonitor,
} from "../../src";

export function urlMonitorCalls(exa: Exa): unknown[] {
  const webhook = { url: "https://example.com/webhook" };
  const url = "https://example.com";
  const search = { query: "q" };
  const searchCreate = { search, webhook };
  const mixedCreate = { search, url, webhook };
  const urlCreate = { type: "url" as const, url, webhook };
  const urlCreateWithSearch = { type: "url" as const, url, search, webhook };
  const namedTarget = { name: "Pricing", url };
  const namedTargets = { name: "Pricing", url, urls: [url] };
  const searchPatch = { name: "Pricing", search };
  const mixedPatch = { name: "Pricing", search, url };
  return [
    exa.monitors.create({ type: "url", url, webhook }),
    exa.monitors.create({ type: "url", urls: [url], webhook }),
    // @ts-expect-error a URL monitor takes url or urls, not both
    exa.monitors.create({ type: "url", url, urls: [url], webhook }),
    // @ts-expect-error a URL monitor needs url or urls
    exa.monitors.create({ type: "url", webhook }),
    exa.monitors.create(searchCreate),
    // @ts-expect-error a search monitor refuses url
    exa.monitors.create(mixedCreate),
    exa.monitors.create(urlCreate),
    // @ts-expect-error a URL monitor refuses search
    exa.monitors.create(urlCreateWithSearch),

    exa.monitors.update("mon_1", { url }),
    exa.monitors.update("mon_1", { urls: [url] }),
    // @ts-expect-error an update sends url or urls, not both
    exa.monitors.update("mon_1", { url, urls: [url] }),
    exa.monitors.update("mon_1", namedTarget),
    // @ts-expect-error an update sends url or urls, not both
    exa.monitors.update("mon_1", namedTargets),
    exa.monitors.update("mon_1", searchPatch),
    // @ts-expect-error an update is for a search monitor or a URL monitor
    exa.monitors.update("mon_1", mixedPatch),
    exa.monitors.update("mon_1", { webhook: { events: [] } }),
    exa.monitors.update("mon_1", { url, name: "Pricing" }),
    // @ts-expect-error a URL monitor's name cannot be cleared
    exa.monitors.update("mon_1", { url, name: null }),

    exa.monitors.list({ type: "url" }),
    // @ts-expect-error a URL monitor listing needs the url type filter
    exa.monitors.list<"url">(),
    // @ts-expect-error the type filter is search, url or all
    exa.monitors.list({ type: "urls" }),
  ];
}

export async function monitorResultTypes(
  exa: Exa,
  stored: ListSearchMonitorsParams,
  wide: ListMonitorsParams,
  urlPatch: UpdateUrlMonitorParams
): Promise<void> {
  const searchOnly: ListSearchMonitorsParams = { type: "search" };
  // @ts-expect-error search listing params refuse the url type filter
  const urlAsSearch: ListSearchMonitorsParams = wide;
  expectTypeOf(await exa.monitors.getAll(wide)).toEqualTypeOf<AnyMonitor[]>();
  expectTypeOf(await exa.monitors.getAll(searchOnly)).toEqualTypeOf<
    SearchMonitor[]
  >();
  expectTypeOf(urlAsSearch).toEqualTypeOf<ListSearchMonitorsParams>();
  expectTypeOf(
    await exa.monitors.update("mon_1", urlPatch)
  ).toEqualTypeOf<AnyMonitor>();
  expectTypeOf(
    await exa.monitors.update("mon_1", { webhook: { events: [] } })
  ).toEqualTypeOf<AnyMonitor>();
  expectTypeOf((await exa.monitors.list()).data).toEqualTypeOf<
    SearchMonitor[]
  >();
  expectTypeOf(await exa.monitors.getAll(stored)).toEqualTypeOf<
    SearchMonitor[]
  >();
  expectTypeOf(await exa.monitors.getAll({ type: "search" })).toEqualTypeOf<
    SearchMonitor[]
  >();
  expectTypeOf(await exa.monitors.getAll({ type: "url" })).toEqualTypeOf<
    UrlMonitor[]
  >();
  for await (const monitor of exa.monitors.listAll({ type: "all" })) {
    expectTypeOf(monitor).toEqualTypeOf<AnyMonitor>();
  }
  expectTypeOf(await exa.monitors.get("mon_1")).toEqualTypeOf<SearchMonitor>();
  expectTypeOf(
    await exa.monitors.update("mon_1", { name: "x" })
  ).toEqualTypeOf<SearchMonitor>();
  expectTypeOf(
    await exa.monitors.update("mon_1", { url: "https://example.com" })
  ).toEqualTypeOf<UrlMonitor>();
  expectTypeOf(
    await exa.monitors.update("mon_1", { name: "x", instructions: null })
  ).toEqualTypeOf<UrlMonitor>();
  expectTypeOf(
    await exa.monitors.delete<UrlMonitor>("mon_1")
  ).toEqualTypeOf<UrlMonitor>();
  expectTypeOf((await exa.monitors.runs.list("mon_1")).data).toEqualTypeOf<
    SearchMonitorRun[]
  >();
  expectTypeOf(
    await exa.monitors.runs.get("mon_1", "run_1")
  ).toEqualTypeOf<SearchMonitorRun>();
}
