// Saves and loads backups in the person's own Mega account.
// Login happens directly with Mega from this device; the password is never saved.

export type MegaLogin = { email: string; password: string; code?: string };

const FOLDER = "Sabr backups";

// Matches backup files written under this and the older app names.
const BACKUP_NAME = /^(sabr|sabrmark|daymark)-backup-.*\.json$/i;

type NodeLike = {
  name: string | null;
  directory: boolean;
  timestamp?: number;
  parent?: NodeLike;
};

function inTrash(node: NodeLike, trash: NodeLike | undefined): boolean {
  for (let p = node.parent; p; p = p.parent) if (p === trash) return true;
  return false;
}

/**
 * Picks the newest backup file in an account. Works from the flat list of every node, because
 * the Mega library only attaches a file to its folder when the folder was listed first, so
 * walking folder.children can miss files that are really there.
 */
export function newestBackup<T extends NodeLike>(nodes: T[], trash?: NodeLike): T | undefined {
  return nodes
    .filter((n) => !n.directory && typeof n.name === "string" && BACKUP_NAME.test(n.name))
    .filter((n) => !inTrash(n, trash))
    .sort(
      (a, b) =>
        (b.timestamp ?? 0) - (a.timestamp ?? 0) || (b.name ?? "").localeCompare(a.name ?? ""),
    )[0];
}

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
    const existing = Object.values(storage.files).find(
      (n) => n.directory && n.name === FOLDER && !inTrash(n, storage.trash),
    );
    const folder = existing ?? (await storage.root.mkdir(FOLDER));
    const size = new TextEncoder().encode(text).byteLength;
    await folder.upload({ name: fileName, size }, text).complete;
  } finally {
    void storage.close().catch(() => {});
  }
}

/** Downloads the newest backup anywhere in the account (this and the older app names). */
export async function loadLatestFromMega(login: MegaLogin): Promise<string | null> {
  const storage = await open(login);
  try {
    const latest = newestBackup(Object.values(storage.files), storage.trash);
    if (!latest) return null;
    return new TextDecoder().decode(await latest.downloadBuffer({}));
  } finally {
    void storage.close().catch(() => {});
  }
}
