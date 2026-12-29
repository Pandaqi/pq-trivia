/**
 * The Edge or Chrome already on this computer, headless. No package.
 *
 * Every framework needs this for pictures and PDFs, so it stays one small
 * module that knows nothing about quizzes. It speaks the debugging protocol
 * over Bun's WebSocket, in a throwaway profile, never the user's own.
 */

import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const WINDOWS = process.platform === "win32";
/** A browser that takes longer than this is stuck. */
const DEADLINE = 90_000;
const START_TIMEOUT = 30_000;
const PICTURE_QUALITY = 88;
const MM_PER_INCH = 25.4;
const STREAM_PART = 4_000_000;

/** Offline, silent and the same every run. */
const FLAGS = [
  "--headless=new",
  "--remote-debugging-port=0",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-background-networking",
  "--disable-component-update",
  "--disable-default-apps",
  "--disable-extensions",
  "--disable-sync",
  "--disable-gpu",
  "--mute-audio",
  "--hide-scrollbars",
  "--force-color-profile=srgb",
  "--font-render-hinting=none",
  "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
];

function candidates(env: NodeJS.ProcessEnv): string[] {
  if (WINDOWS) {
    const roots = [env["PROGRAMFILES"], env["PROGRAMFILES(X86)"], env["LOCALAPPDATA"]];
    const programs = ["Google/Chrome/Application/chrome.exe", "Microsoft/Edge/Application/msedge.exe"];
    return programs.flatMap((program) =>
      roots.filter((root) => root !== undefined).map((root) => join(root, program)),
    );
  }
  if (process.platform === "darwin") {
    return [
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    ];
  }
  return ["google-chrome", "chromium", "chromium-browser", "microsoft-edge"]
    .map((name) => Bun.which(name))
    .filter((path) => path !== null);
}

/** `PQ_BROWSER` wins, and is then the only one looked at. */
export function findBrowser(env: NodeJS.ProcessEnv = process.env): string | null {
  const chosen = env["PQ_BROWSER"];
  const paths = chosen === undefined || chosen === "" ? candidates(env) : [chosen];
  return paths.find((path) => existsSync(path)) ?? null;
}

export interface View {
  readonly width: number;
  readonly height: number;
  readonly media?: "screen" | "print";
}

export interface Paper {
  /** Millimetres. */
  readonly width: number;
  readonly height: number;
  readonly margin: number;
}

export interface Page {
  /** Loads a page at this size and waits for it. */
  open(url: string, view: View): Promise<void>;
  /** Runs before the scripts of every page opened after this. */
  prepare(script: string): Promise<void>;
  /** The value of the expression. A promise is awaited. */
  evaluate<T>(expression: string): Promise<T>;
  screenshot(): Promise<Uint8Array>;
  pdf(paper: Paper): Promise<Uint8Array>;
}

type Reply = Record<string, unknown>;

interface Waiting {
  resolve(value: Reply): void;
  reject(error: Error): void;
}

async function connect(url: string) {
  const socket = new WebSocket(url);
  const waiting = new Map<number, Waiting>();
  const events = new Map<string, () => void>();
  let id = 0;
  const failAll = (reason: string) => {
    for (const one of waiting.values()) one.reject(new Error(reason));
    waiting.clear();
  };
  socket.onmessage = (message) => {
    const data = JSON.parse(String(message.data)) as {
      id?: number;
      method?: string;
      result?: Reply;
      error?: { message: string };
    };
    if (data.method !== undefined) events.get(data.method)?.();
    const one = data.id === undefined ? undefined : waiting.get(data.id);
    if (one === undefined) return;
    waiting.delete(data.id!);
    if (data.error === undefined) one.resolve(data.result ?? {});
    else one.reject(new Error(data.error.message));
  };
  socket.onclose = () => failAll("The browser closed the connection.");
  await new Promise<void>((resolve, reject) => {
    socket.onopen = () => resolve();
    socket.onerror = () => reject(new Error("Cannot talk to the browser."));
  });
  const send = (method: string, params: Reply = {}) =>
    new Promise<Reply>((resolve, reject) => {
      id += 1;
      waiting.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  const once = (method: string) =>
    new Promise<void>((resolve) => events.set(method, resolve));
  return { send, once, close: () => socket.close() };
}

type Connection = Awaited<ReturnType<typeof connect>>;

const bytesOf = (reply: Reply) =>
  new Uint8Array(Buffer.from(String(reply["data"]), "base64"));

async function readStream(send: Connection["send"], handle: unknown): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  let done = false;
  while (!done) {
    const reply = await send("IO.read", { handle, size: STREAM_PART });
    parts.push(Buffer.from(String(reply["data"]), reply["base64Encoded"] === true ? "base64" : "utf8"));
    done = reply["eof"] === true;
  }
  await send("IO.close", { handle });
  return new Uint8Array(Buffer.concat(parts));
}

export function pageOf({ send, once }: Connection): Page {
  const evaluate = async <T>(expression: string): Promise<T> => {
    const reply = (await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })) as { result: { value: T }; exceptionDetails?: { exception?: { description?: string } } };
    if (reply.exceptionDetails !== undefined) {
      throw new Error(reply.exceptionDetails.exception?.description ?? "The page failed.");
    }
    return reply.result.value;
  };
  return {
    evaluate,
    async open(url, view) {
      await send("Emulation.setDeviceMetricsOverride", {
        width: view.width,
        height: view.height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await send("Emulation.setEmulatedMedia", {
        media: view.media ?? "screen",
        features: [
          { name: "prefers-color-scheme", value: "light" },
          { name: "prefers-reduced-motion", value: "reduce" },
        ],
      });
      const loaded = once("Page.loadEventFired");
      await send("Page.navigate", { url });
      await loaded;
    },
    async prepare(source) {
      await send("Page.addScriptToEvaluateOnNewDocument", { source });
    },
    async screenshot() {
      return bytesOf(await send("Page.captureScreenshot", { format: "webp", quality: PICTURE_QUALITY }));
    },
    async pdf(paper) {
      const inches = (mm: number) => mm / MM_PER_INCH;
      const { stream } = await send("Page.printToPDF", {
        paperWidth: inches(paper.width),
        paperHeight: inches(paper.height),
        marginTop: inches(paper.margin),
        marginBottom: inches(paper.margin),
        marginLeft: inches(paper.margin),
        marginRight: inches(paper.margin),
        printBackground: true,
        generateTaggedPDF: false,
        transferMode: "ReturnAsStream",
      });
      return readStream(send, stream);
    },
  };
}

/** The browser writes its port into the profile when it is ready. */
async function firstPage(file: string): Promise<string | undefined> {
  const [port, path] = readFileSync(file, "utf8").split("\n");
  if (port === undefined || path === undefined) return undefined;
  const list = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as {
    type: string;
    webSocketDebuggerUrl: string;
  }[];
  return list.find((entry) => entry.type === "page")?.webSocketDebuggerUrl;
}

async function addressOf(profile: string, alive: () => boolean): Promise<string> {
  const file = join(profile, "DevToolsActivePort");
  const until = Date.now() + START_TIMEOUT;
  while (Date.now() < until && alive()) {
    // The file may be half written, or still locked. Then try again.
    const url = await firstPage(file).catch(() => undefined);
    if (url !== undefined) return url;
    await Bun.sleep(50);
  }
  throw new Error("The browser did not start.");
}

/** Ends the process we started, with its children. Nothing else. */
function killTree(pid: number): void {
  if (WINDOWS) {
    spawnSync("taskkill", ["/F", "/T", "/PID", String(pid)], { stdio: "ignore" });
    return;
  }
  try {
    process.kill(-pid, "SIGKILL");
  } catch {
    // Already gone.
  }
}

/**
 * Windows lets go of the files a moment after the processes, so try a while.
 * A folder that stays is a pity, not a failed export.
 */
async function discard(folder: string): Promise<void> {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const gone = await rm(folder, { recursive: true, force: true }).then(
      () => true,
      () => false,
    );
    if (gone) return;
    await Bun.sleep(100);
  }
  console.warn(`Could not delete ${folder}. You may.`);
}

/** One browser for the whole job. It is gone afterwards, also after a mistake. */
export async function withBrowser<T>(program: string, work: (page: Page) => Promise<T>): Promise<T> {
  const profile = mkdtempSync(join(tmpdir(), "pq-browser-"));
  const child = spawn(program, [...FLAGS, `--user-data-dir=${profile}`, "about:blank"], {
    stdio: "ignore",
    detached: !WINDOWS,
  });
  let exited = false;
  const gone = new Promise<void>((resolve) => {
    const done = () => {
      exited = true;
      resolve();
    };
    child.once("exit", done);
    child.once("error", done);
  });
  const stop = () => {
    if (!exited && child.pid !== undefined) killTree(child.pid);
  };
  const interrupted = () => {
    stop();
    process.exit(130);
  };
  process.once("SIGINT", interrupted);
  process.once("SIGTERM", interrupted);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("The browser took too long.")), DEADLINE);
    });
    const job = async () => {
      const connection = await connect(await addressOf(profile, () => !exited));
      await connection.send("Page.enable");
      const result = await work(pageOf(connection));
      connection.close();
      return result;
    };
    return await Promise.race([job(), late]);
  } finally {
    clearTimeout(timer);
    stop();
    await gone;
    process.off("SIGINT", interrupted);
    process.off("SIGTERM", interrupted);
    await discard(profile);
  }
}
