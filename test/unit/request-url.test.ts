import { describe, expect, it } from "vitest";
import Exa from "../../src";

type QueryParams = Parameters<Exa["rawRequest"]>[3];

describe.each(["request", "rawRequest"] as const)("%s query string", (method) => {
  it.each<[string, QueryParams, string]>([
    ["an empty object", {}, ""],
    ["only undefined values", { cursor: undefined }, ""],
    ["an empty array", { ids: [] }, ""],
    [
      "an escaped string and a repeated array",
      { q: "a b&c=d", ids: ["x", "y"] },
      "?q=a+b%26c%3Dd&ids=x&ids=y",
    ],
  ])("sends %s", async (_case, params, query) => {
    const urls: string[] = [];
    const exa = new Exa("test-key", "https://api.example.test", {
      fetch: async (input) => {
        urls.push(String(input));
        return Response.json({});
      },
    });

    await exa[method]("/things", "GET", undefined, params);

    expect(urls).toEqual([`https://api.example.test/things${query}`]);
  });
});
