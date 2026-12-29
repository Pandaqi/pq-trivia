import { describe, expect, test } from "bun:test";
import { pageOf } from "../../src/cli/browser";

describe("a printed page from the browser", () => {
  test("comes back in pieces, so a heavy quiz does not break the connection", async () => {
    const parts = ["%PDF-", "1.4 heavy ", "pictures"];
    const asked: string[] = [];
    const left = [...parts];
    const send = async (method: string, params: Record<string, unknown> = {}) => {
      asked.push(method);
      if (method === "Page.printToPDF") {
        expect(params["transferMode"]).toBe("ReturnAsStream");
        return { stream: "7" };
      }
      if (method === "IO.read") {
        expect(params["handle"]).toBe("7");
        const data = Buffer.from(left.shift()!).toString("base64");
        return { data, base64Encoded: true, eof: left.length === 0 };
      }
      return {};
    };
    const page = pageOf({ send, once: async () => {}, close: () => {} });
    const bytes = await page.pdf({ width: 210, height: 297, margin: 10 });
    expect(Buffer.from(bytes).toString()).toBe(parts.join(""));
    expect(asked.filter((method) => method === "IO.read")).toHaveLength(3);
    expect(asked.at(-1)).toBe("IO.close");
  });
});
