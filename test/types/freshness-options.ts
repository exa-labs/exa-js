/**
 * Compile-time checks: calls that set both `maxAgeHours` and `livecrawl`
 * do not compile, because the API refuses the pair, and calls that set one
 * keep compiling. Nothing here runs; `npm run typecheck` fails if an
 * expected error disappears.
 */
import type Exa from "../../src";
import type { ContentsOptions, RegularSearchOptions } from "../../src";

export function freshnessOptionCalls(
  exa: Exa,
  stored: ContentsOptions,
  storedSearch: RegularSearchOptions
): unknown[] {
  const url = "https://example.com";
  const storedConflict = {
    numResults: 1,
    contents: { maxAgeHours: 1, livecrawl: "always" as const },
  };
  return [
    exa.getContents(url, {
      text: true,
      maxAgeHours: 1,
      // @ts-expect-error `livecrawl` cannot be combined with `maxAgeHours`.
      livecrawl: "always",
    }),
    exa.search("query", {
      contents: {
        text: true,
        maxAgeHours: 1,
        // @ts-expect-error `livecrawl` cannot be combined with `maxAgeHours`.
        livecrawl: "always",
      },
    }),
    // A stored object reaches the overloads without contents too.
    // @ts-expect-error `livecrawl` cannot be combined with `maxAgeHours`.
    exa.search("query", storedConflict),
    // @ts-expect-error `livecrawl` cannot be combined with `maxAgeHours`.
    exa.findSimilar(url, storedConflict),
    exa.searchAndContents("query", {
      maxAgeHours: 1,
      // @ts-expect-error `livecrawl` cannot be combined with `maxAgeHours`.
      livecrawl: "always",
    }),
    exa.getContents(url, { text: true, maxAgeHours: 1 }),
    exa.search("query", { contents: { text: true, maxAgeHours: 0 } }),
    exa.getContents(url, { text: true, livecrawl: "always" }),
    exa.getContents(url, stored),
    exa.search("query", { contents: stored }),
    exa.search("query", storedSearch),
    exa.search("query", { numResults: 1 }),
  ];
}
