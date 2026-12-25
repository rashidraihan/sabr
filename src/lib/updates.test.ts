import { describe, expect, it, vi } from "vitest";
import { afterEach } from "vitest";
import { checkForUpdate, parseBuild, startUpdate, updateMessage } from "./updates";

const release = (tag: string, assets: { name: string; browser_download_url: string }[]) =>
  vi
    .fn()
    .mockResolvedValue({ ok: true, status: 200, json: async () => ({ tag_name: tag, assets }) });
const APK = [
  {
    name: "sabr.apk",
    browser_download_url: "https://github.com/rashidraihan/sabr/releases/download/v1.0.9/sabr.apk",
  },
];

describe("update check", () => {
  it("reads build numbers from release tags", () => {
    expect(parseBuild("v1.0.12")).toBe(12);
    expect(parseBuild("1.0.3")).toBe(3);
    expect(parseBuild("nightly")).toBeNull();
  });

  it("offers a newer release", async () => {
    expect(await checkForUpdate(7, release("v1.0.9", APK))).toEqual({
      build: 9,
      version: "1.0.9",
      url: APK[0]!.browser_download_url,
    });
  });

  it("stays quiet when this build is current or newer", async () => {
    expect(await checkForUpdate(9, release("v1.0.9", APK))).toBeNull();
    expect(await checkForUpdate(10, release("v1.0.9", APK))).toBeNull();
  });

  it("ignores releases without the APK or with an odd tag", async () => {
    expect(await checkForUpdate(1, release("v1.0.9", []))).toBeNull();
    expect(await checkForUpdate(1, release("beta", APK))).toBeNull();
  });

  it("throws when GitHub can't be reached", async () => {
    const down = vi.fn().mockResolvedValue({ ok: false, status: 403 });
    await expect(checkForUpdate(1, down)).rejects.toThrow("403");
  });
});

type Win = { Capacitor?: unknown };
const w = globalThis as unknown as { window: Win };
const info = {
  build: 9,
  version: "1.0.9",
  url: "https://github.com/rashidraihan/sabr/releases/download/v1.0.9/sabr.apk",
};
afterEach(() => {
  delete w.window.Capacitor;
});
const withPlugins = (plugins: Record<string, unknown>) => {
  w.window.Capacitor = { isNativePlatform: () => true, Plugins: plugins };
};

describe("starting an update", () => {
  it("downloads inside the app and reports progress", async () => {
    const remove = vi.fn().mockResolvedValue(undefined);
    let push: (d: { percent: number }) => void = () => {};
    const addListener = vi.fn(async (_e: string, cb: typeof push) => {
      push = cb;
      return { remove };
    });
    const install = vi.fn(async () => push({ percent: 40 }));
    withPlugins({ AppUpdate: { install, addListener } });
    const seen: number[] = [];
    expect(await startUpdate(info, (p) => seen.push(p))).toBe("installing");
    expect(install).toHaveBeenCalledWith({ url: info.url });
    expect(seen).toEqual([40]);
    expect(remove).toHaveBeenCalled();
  });

  it("reports the one-time permission request", async () => {
    const err = Object.assign(new Error("Allow installing from Sabr"), {
      code: "NEEDS_PERMISSION",
    });
    withPlugins({ AppUpdate: { install: vi.fn().mockRejectedValue(err), addListener: vi.fn() } });
    expect(await startUpdate(info)).toBe("needs-permission");
  });

  it("falls back to the browser on an older build", async () => {
    const openUrl = vi.fn().mockResolvedValue(undefined);
    withPlugins({ OpenDocument: { openUrl } });
    expect(await startUpdate(info)).toBe("browser");
    expect(openUrl).toHaveBeenCalledWith({ url: info.url });
  });

  it("fails cleanly when the download breaks", async () => {
    withPlugins({
      AppUpdate: { install: vi.fn().mockRejectedValue(new Error("Download failed")) },
    });
    expect(await startUpdate(info)).toBe("failed");
    expect(updateMessage("failed").error).toBe(true);
    expect(updateMessage("installing").error).toBe(false);
  });
});
