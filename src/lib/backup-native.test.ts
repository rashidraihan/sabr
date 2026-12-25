import { afterEach, describe, expect, it, vi } from "vitest";
import { downloadBackup, shareBackup } from "./backup";
import { readDB } from "./store";

type Win = { Capacitor?: unknown };
const w = globalThis as unknown as { window: Win };

function native(fs: Record<string, unknown>, share: Record<string, unknown> = {}) {
  w.window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: { Filesystem: fs, Share: share },
  };
}

afterEach(() => {
  delete w.window.Capacitor;
});

describe("backup in the Android app", () => {
  it("saves into Documents/Sabr", async () => {
    const writeFile = vi.fn().mockResolvedValue({ uri: "file:///x" });
    native({ writeFile });
    const { message, confirmed } = await downloadBackup();
    expect(message).toMatch(/^Saved to Documents\/Sabr\/sabr-backup-.*\.json$/);
    expect(confirmed).toBe(true);
    expect(readDB().profile.last_backup_at).toBeTruthy();
    expect(writeFile).toHaveBeenCalledWith(
      expect.objectContaining({ directory: "DOCUMENTS", recursive: true, encoding: "utf8" }),
    );
    expect(JSON.parse((writeFile.mock.calls[0]![0] as { data: string }).data).app).toBe("sabr");
  });

  it("falls back to the share sheet when Documents is refused", async () => {
    const writeFile = vi
      .fn()
      .mockRejectedValueOnce(new Error("Permission denied"))
      .mockResolvedValue({ uri: "file:///cache/x.json" });
    const share = vi.fn().mockResolvedValue({ activityType: "com.google.android.apps.docs" });
    native({ writeFile }, { share });
    const result = await downloadBackup();
    expect(result.confirmed).toBe(false);
    expect(result.message).toBe("Opened in Drive. Check there that it saved.");
    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ files: ["file:///cache/x.json"] }),
    );
  });

  it("doesn't mark a backup done when the share menu is dismissed", async () => {
    const before = readDB().profile.last_backup_at;
    const writeFile = vi.fn().mockResolvedValue({ uri: "file:///cache/z.json" });
    const share = vi.fn().mockRejectedValue(new Error("Share canceled"));
    native({ writeFile }, { share });
    await expect(shareBackup()).rejects.toThrow(/cancel/i);
    expect(readDB().profile.last_backup_at).toBe(before);
  });

  it("treats a sheet closed without picking an app as cancelled", async () => {
    const writeFile = vi.fn().mockResolvedValue({ uri: "file:///cache/w.json" });
    const share = vi.fn().mockResolvedValue({ activityType: "" });
    native({ writeFile }, { share });
    await expect(shareBackup()).rejects.toThrow(/cancel/i);
  });

  it("names the app the person picked, and never says the backup is saved", async () => {
    const writeFile = vi.fn().mockResolvedValue({ uri: "file:///cache/v.json" });
    const share = vi.fn().mockResolvedValue({ activityType: "nz.mega.android" });
    native({ writeFile }, { share });
    const result = await shareBackup();
    expect(result).toEqual({
      message: "Opened in MEGA. Check there that it saved.",
      confirmed: false,
    });
  });

  it("shares a cached file through the share sheet", async () => {
    const writeFile = vi.fn().mockResolvedValue({ uri: "file:///cache/y.json" });
    const share = vi.fn().mockResolvedValue({ activityType: "com.google.android.apps.docs" });
    native({ writeFile }, { share });
    const result = await shareBackup();
    expect(result.confirmed).toBe(false);
    expect(writeFile).toHaveBeenCalledWith(expect.objectContaining({ directory: "CACHE" }));
    expect(share).toHaveBeenCalledOnce();
  });
});

describe("document picker", () => {
  it("returns the text of the chosen file", async () => {
    const { pickBackupText } = await import("./native-files");
    w.window.Capacitor = {
      isNativePlatform: () => true,
      Plugins: { OpenDocument: { pick: vi.fn().mockResolvedValue({ text: '{"app":"sabr"}' }) } },
    };
    expect(await pickBackupText()).toBe('{"app":"sabr"}');
  });

  it("returns null when the person backs out", async () => {
    const { pickBackupText } = await import("./native-files");
    w.window.Capacitor = {
      isNativePlatform: () => true,
      Plugins: { OpenDocument: { pick: vi.fn().mockRejectedValue(new Error("Picker canceled")) } },
    };
    expect(await pickBackupText()).toBeNull();
  });

  it("passes real errors through and reports 'no picker' outside the app", async () => {
    const { pickBackupText } = await import("./native-files");
    w.window.Capacitor = {
      isNativePlatform: () => true,
      Plugins: {
        OpenDocument: { pick: vi.fn().mockRejectedValue(new Error("Couldn't read that file")) },
      },
    };
    await expect(pickBackupText()).rejects.toThrow("Couldn't read");
    delete w.window.Capacitor;
    expect(await pickBackupText()).toBeUndefined();
  });
});
