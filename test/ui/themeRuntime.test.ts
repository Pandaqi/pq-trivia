import { afterAll, afterEach, beforeAll, describe, expect, test } from "bun:test";
import { installDom, type TestDom } from "./dom";
import { loadTheme, setTheme, themeFromFiles, themeFromText } from "../../src/ui/platform/browser/theme";

const THEME = [
  "# Night",
  "",
  "## colors",
  "paper => #ffffff",
  "ink => #111111",
  "",
  "## art",
  "background => a.svg | b.svg",
  "background-strength => 0.2",
  "",
  "## feel",
  "motion => none",
  "",
  "## mood: night",
  "paper => #000000",
  "",
  "## quiz",
  "",
  "### title",
  "look => marker",
].join("\n");

function player(display?: string): HTMLElement {
  const host = document.createElement("div");
  if (display !== undefined) host.setAttribute("data-pq-display", display);
  const root = document.createElement("div");
  root.className = "pq-quiz";
  host.append(root);
  document.body.append(host);
  return root;
}

let dom: TestDom;
beforeAll(() => {
  dom = installDom();
});
afterAll(() => dom.uninstall());

afterEach(() => {
  setTheme(null);
  document.body.replaceChildren();
});

describe("a theme on a player", () => {
  test("applies, changes mood and leaves nothing behind", () => {
    const root = player();
    const theme = themeFromText(THEME, "themes/night/");
    theme.apply(root, "q1", "night");
    expect(root.getAttribute("data-themed")).toBe("on");
    expect(root.getAttribute("data-mood")).toBe("night");
    expect(root.getAttribute("data-look-title")).toBe("marker");
    expect(root.getAttribute("data-pq-motion")).toBe("still");
    expect(root.style.getPropertyValue("--pq-theme-image")).toContain("themes/night/");
    expect(document.head.querySelector("style[data-pq-theme]")?.textContent).toContain("--theme-ink");

    theme.apply(root, "q1", null);
    expect(root.getAttribute("data-mood")).toBeNull();

    theme.clear(root);
    theme.destroy();
    expect([...root.attributes].map((one) => one.name)).toEqual(["class"]);
    expect(root.getAttribute("style")).toBeFalsy();
    expect(document.head.querySelector("[data-pq-theme]")).toBeNull();
  });

  test("the visitor's high contrast drops the pictures and colours", () => {
    const root = player("high-contrast");
    themeFromText(THEME, "themes/night/").apply(root, "q1", null);
    expect(root.getAttribute("data-themed")).toBe("contrast");
    expect(root.style.getPropertyValue("--pq-theme-image")).toBe("");
  });

  test("the site's motion wins", () => {
    const root = player();
    root.parentElement?.setAttribute("data-pq-motion", "full");
    themeFromText(THEME, "themes/night/").apply(root, "q1", null);
    expect(root.getAttribute("data-pq-motion")).toBeNull();
  });

  test("a folder picked from disk", async () => {
    const file = (path: string, body: string) =>
      Object.defineProperty(new File([body], path.split("/").pop() ?? path), "webkitRelativePath", { value: path });
    const theme = await themeFromFiles([
      file("night/night.theme", "# Disk\nextends => base.theme\n"),
      file("night/base.theme", THEME),
      file("night/a.svg", "<svg/>"),
    ]);
    expect(theme.label).toBe("Disk");
    expect(theme.images[0]).toStartWith("blob:");
    theme.destroy();
  });

  test("a stylesheet on its own", async () => {
    const theme = await loadTheme("https://example.test/skin.css");
    expect(document.head.querySelector("link[data-pq-theme]")?.getAttribute("href")).toBe("https://example.test/skin.css");
    theme.destroy();
  });
});
