import { describe, expect, it, vi } from "vitest";
import { checkForUpdate, parseBuild } from "./updates";

const release = (tag: string, assets: { name: string; browser_download_url: string }[]) =>
  vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ tag_name: tag, assets }) });
const APK = [{ name: "sabr.apk", browser_download_url: "https://github.com/rashidraihan/sabr/releases/download/v1.0.9/sabr.apk" }];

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
