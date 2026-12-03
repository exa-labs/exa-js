/**
 * A program that imports the built package the way a Node application does,
 * with no DOM lib. The package's typings must not add DOM globals to it: they
 * conflict with the Node and undici types such a program uses. Nothing here
 * runs; `npm run typecheck:package` fails if a DOM global appears or the
 * `fetch` option stops being typed.
 */
import Exa from "exa-js";

export const exa = new Exa("key", undefined, { fetch: globalThis.fetch });

// @ts-expect-error `fetch` must be a fetch function
export const notFetch = new Exa("key", undefined, { fetch: "fetch" });

// @ts-expect-error `document` is a DOM global and this program has no DOM lib
export const page = document;
