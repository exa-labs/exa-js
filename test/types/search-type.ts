/**
 * Compile-time checks for the search `type` option: the deep search types
 * take the deep-only options, the other types refuse them, and
 * `streamSearch` refuses `lite`. Nothing here runs; `npm run typecheck`
 * fails if an expected error disappears. Each `@ts-expect-error` call has a
 * compiling sibling that differs only in the refused field, so it fails for
 * that refusal and no other.
 */
import type Exa from "../../src";

export function searchTypeCalls(exa: Exa): unknown[] {
  return [
    exa.search("q", { type: "deep", additionalQueries: ["a"] }),
    exa.search("q", { type: "deep-reasoning", additionalQueries: ["a"] }),
    exa.streamSearch("q", { type: "deep", additionalQueries: ["a"] }),

    exa.search("q", { type: "auto" }),
    // @ts-expect-error additionalQueries is only for deep search types
    exa.search("q", { type: "auto", additionalQueries: ["a"] }),
    exa.search("q", { type: "lite" }),
    // @ts-expect-error additionalQueries is only for deep search types
    exa.search("q", { type: "lite", additionalQueries: ["a"] }),
    exa.search("q", {}),
    // @ts-expect-error additionalQueries is only for deep search types
    exa.search("q", { additionalQueries: ["a"] }),
    exa.streamSearch("q", { type: "auto" }),
    // @ts-expect-error additionalQueries is only for deep search types
    exa.streamSearch("q", { type: "auto", additionalQueries: ["a"] }),

    // @ts-expect-error lite does not support streaming
    exa.streamSearch("q", { type: "lite" }),
  ];
}
