import { Buffer } from "node:buffer";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Exa, { ExaError } from "../../src";
import {
  CompanyEntity,
  CreateImportParameters,
  CreateImportParametersFormat,
  ImportStatus,
  UpdateImport,
} from "../../src/websets/openapi";
import { afterFakeTime, scriptedExa, scriptedFetch } from "./helpers";

const importWith = (status: ImportStatus) => ({
  id: "import_123456",
  object: "import",
  status,
  failedMessage: status === ImportStatus.failed ? "Test failure" : null,
});

describe("Websets Imports API", () => {
  describe("Import Operations", () => {
    it("should create a new Import", async () => {
      const response = {
        ...importWith(ImportStatus.pending),
        uploadUrl: "https://test-bucket.s3.amazonaws.com/upload-url",
      };
      const { exa, sent } = scriptedExa([response]);
      const createParams: CreateImportParameters = {
        title: "Test Company Import",
        count: 5,
        size: 1,
        format: CreateImportParametersFormat.csv,
        entity: { type: "company" } as CompanyEntity,
        csv: { identifier: 1 },
        metadata: { source: "test", description: "Test import" },
      };

      const result = await exa.websets.imports.create(createParams);

      expect(sent).toMatchObject([
        { method: "POST", path: "/websets/v0/imports", body: createParams },
      ]);
      expect(result).toEqual(response);
    });

    it("should get an Import by ID", async () => {
      const response = importWith(ImportStatus.completed);
      const { exa, sent } = scriptedExa([response]);

      const result = await exa.websets.imports.get("import_123456");

      expect(sent).toMatchObject([
        { method: "GET", path: "/websets/v0/imports/import_123456" },
      ]);
      expect(result).toEqual(response);
    });

    it("should update an Import", async () => {
      const response = importWith(ImportStatus.completed);
      const { exa, sent } = scriptedExa([response]);
      const updateParams: UpdateImport = {
        title: "Updated Test Import",
        metadata: { source: "test", description: "Updated" },
      };

      const result = await exa.websets.imports.update(
        "import_123456",
        updateParams
      );

      expect(sent).toMatchObject([
        {
          method: "PATCH",
          path: "/websets/v0/imports/import_123456",
          body: updateParams,
        },
      ]);
      expect(result).toEqual(response);
    });

    it("should delete an Import", async () => {
      const response = importWith(ImportStatus.completed);
      const { exa, sent } = scriptedExa([response]);

      const result = await exa.websets.imports.delete("import_123456");

      expect(sent).toMatchObject([
        { method: "DELETE", path: "/websets/v0/imports/import_123456" },
      ]);
      expect(result).toEqual(response);
    });
  });

  describe("Wait Until Completed", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("should wait until import is completed", async () => {
      vi.useFakeTimers();
      const completed = importWith(ImportStatus.completed);
      const { exa, sent } = scriptedExa([
        importWith(ImportStatus.processing),
        completed,
      ]);
      const onPoll = vi.fn();

      const result = await afterFakeTime(
        exa.websets.imports.waitUntilCompleted("import_123456", {
          timeout: 10000,
          pollInterval: 1000,
          onPoll,
        }),
        1000
      );

      expect(result).toEqual(completed);
      expect(sent).toMatchObject([
        { method: "GET", path: "/websets/v0/imports/import_123456" },
        { method: "GET", path: "/websets/v0/imports/import_123456" },
      ]);
      expect(onPoll.mock.calls).toEqual([
        [ImportStatus.processing],
        [ImportStatus.completed],
      ]);
    });

    it("should throw error when import fails", async () => {
      const { exa } = scriptedExa([importWith(ImportStatus.failed)]);

      await expect(
        exa.websets.imports.waitUntilCompleted("import_123456")
      ).rejects.toThrow("Import import_123456 failed: Test failure");
    });

    it("should throw error when import times out", async () => {
      vi.useFakeTimers();
      const { exa } = scriptedExa(() => importWith(ImportStatus.processing));

      await expect(
        afterFakeTime(
          exa.websets.imports.waitUntilCompleted("import_123456", {
            timeout: 100,
            pollInterval: 50,
          }),
          150
        )
      ).rejects.toThrow("Import import_123456 did not complete within 100ms");
    });
  });
});

describe("Websets Imports CSV upload", () => {
  let server: Server;
  /** The bodies of the uploads the server received. */
  let uploads: Buffer[];
  let uploadUrl: string;

  beforeEach(async () => {
    uploads = [];
    server = createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        uploads.push(Buffer.concat(chunks));
        res.writeHead(200);
        res.end();
      });
    });
    await new Promise<void>((resolve) =>
      server.listen(0, "127.0.0.1", resolve)
    );
    const { port } = server.address() as AddressInfo;
    uploadUrl = `http://127.0.0.1:${port}/upload`;
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  });

  /**
   * A client whose import create answers with the local upload URL and
   * whose fetch records the upload and passes it on to the local server.
   */
  const importsClient = () => {
    const scripted = scriptedFetch([{ id: "import_123456", uploadUrl }]);
    const puts: string[] = [];
    const exa = new Exa("test-key", "https://api.exa.ai", {
      fetch: (input, init) => {
        if (init?.method !== "PUT") {
          return scripted.fetch(input, init);
        }
        puts.push(String(input));
        return fetch(input, init);
      },
    });
    return { exa, sent: scripted.sent, puts };
  };

  const params = { title: "Companies", entity: { type: "company" as const } };
  const csv = "name,url\nAcme,https://acme.example\n";

  it.each([
    ["a string", csv],
    ["a Buffer", Buffer.from(csv, "utf8")],
    ["a Uint8Array", new TextEncoder().encode(csv)],
    [
      "a Uint8Array view into a larger buffer",
      new Uint8Array(
        new TextEncoder().encode(`xx${csv}yy`).buffer,
        2,
        csv.length
      ),
    ],
  ])("uploads the CSV given as %s byte for byte", async (_name, data) => {
    const { exa, sent } = importsClient();

    await exa.websets.imports.create(params, data);

    expect(uploads).toHaveLength(1);
    expect(uploads[0].toString("utf8")).toBe(csv);
    expect(sent).toMatchObject([
      {
        method: "POST",
        path: "/websets/v0/imports",
        body: { title: "Companies", format: "csv", size: csv.length, count: 1 },
      },
    ]);
  });

  it.each([
    ["a string", csv],
    ["a Uint8Array", new TextEncoder().encode(csv)],
  ])(
    "uploads the CSV given as %s where there is no Buffer global",
    async (_name, data) => {
      // Node's Response reads its body with Buffer, so the API's reply is a
      // plain object with the fields a fetch Response has.
      const created = JSON.stringify({ id: "import_123456", uploadUrl });
      const sent: unknown[] = [];
      // Node's own fetch needs Buffer, so the upload goes to a stub here, as
      // it would to a browser's fetch.
      const bodies: unknown[] = [];
      const exa = new Exa("test-key", "https://api.exa.ai", {
        fetch: async (_url, init) => {
          if (init?.method === "PUT") {
            bodies.push(init.body);
            return { ok: true, status: 200 } as Response;
          }
          sent.push(JSON.parse(String(init?.body)));
          return {
            ok: true,
            status: 200,
            headers: new Headers({ "content-type": "application/json" }),
            text: async () => created,
          } as Response;
        },
      });
      vi.stubGlobal("Buffer", undefined);
      try {
        await exa.websets.imports.create(params, data);
      } finally {
        vi.unstubAllGlobals();
      }

      expect(bodies).toHaveLength(1);
      expect(bodies[0]).toBeInstanceOf(Uint8Array);
      expect(new TextDecoder().decode(bodies[0] as Uint8Array)).toBe(csv);
      expect(sent).toMatchObject([{ size: csv.length, count: 1 }]);
    }
  );

  it("uploads through the client's fetch option", async () => {
    const { exa, puts } = importsClient();

    await exa.websets.imports.create(params, csv);

    expect(puts).toEqual([uploadUrl]);
    expect(uploads[0]?.toString("utf8")).toBe(csv);
  });

  it("rejects CSV data that is neither a string nor bytes", async () => {
    const { exa, sent } = importsClient();

    await expect(
      exa.websets.imports.create(params, 42 as unknown as string)
    ).rejects.toBeInstanceOf(ExaError);
    expect(sent).toHaveLength(0);
    expect(uploads).toHaveLength(0);
  });
});
