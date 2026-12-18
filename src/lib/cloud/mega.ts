// Saves and loads backups in the person's own Mega account.
// Login happens directly with Mega from this device; the password is never saved.

export type MegaLogin = { email: string; password: string; code?: string };

const FOLDER = "Sabr backups";
// Backups saved before the app was renamed live in these older folders.
const OLD_FOLDERS = ["Sabr backups", "Daymark backups"];

async function open({ email, password, code }: MegaLogin) {
  const { Storage } = await import("megajs/dist/main.browser-es.mjs");
  try {
    return await new Storage({
      email: email.trim(),
      password,
      ...(code ? { secondFactorCode: code.trim() } : {}),
    }).ready;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("EMFAREQUIRED")) throw new Error("NEEDS_CODE");
    if (msg.includes("ENOENT") || msg.includes("EARGS") || msg.includes("-9"))
      throw new Error("Mega didn't accept that email or password");
    throw new Error("Couldn't reach Mega. Check your connection and try again.");
  }
}

export async function saveToMega(login: MegaLogin, fileName: string, text: string) {
  const storage = await open(login);
  try {
    const root = storage.root;
    const folder =
      root.children?.find((n) => n.directory && n.name === FOLDER) ?? (await root.mkdir(FOLDER));
    const size = new TextEncoder().encode(text).byteLength;
    await folder.upload({ name: fileName, size }, text).complete;
  } finally {
    void storage.close().catch(() => {});
  }
}

/** Downloads the newest backup from the Sabr folder, or the older Sabr / Daymark ones. */
export async function loadLatestFromMega(login: MegaLogin): Promise<string | null> {
  const storage = await open(login);
  try {
    const files = [FOLDER, ...OLD_FOLDERS]
      .flatMap(
        (name) =>
          storage.root.children?.find((n) => n.directory && n.name === name)?.children ?? [],
      )
      .filter((n) => !n.directory && n.name.endsWith(".json"))
      .sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0));
    const latest = files[0];
    if (!latest) return null;
    return new TextDecoder().decode(await latest.downloadBuffer({}));
  } finally {
    void storage.close().catch(() => {});
  }
}
