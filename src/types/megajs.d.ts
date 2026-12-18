// Minimal types for the parts of the Mega library Sabr uses (its own types don't load here).
declare module "megajs/dist/main.browser-es.mjs" {
  export interface MegaNode {
    name: string | null;
    directory: boolean;
    timestamp?: number;
    parent?: MegaNode;
    children?: MegaNode[];
    mkdir(name: string): Promise<MegaNode>;
    upload(opts: { name: string; size: number }, source: string): { complete: Promise<MegaNode> };
    downloadBuffer(opts: object): Promise<Uint8Array>;
  }
  export class Storage {
    constructor(opts: { email: string; password: string; secondFactorCode?: string });
    ready: Promise<Storage>;
    root: MegaNode;
    trash?: MegaNode;
    /** Every node in the account, keyed by id (not just the ones attached to a folder). */
    files: Record<string, MegaNode>;
    close(): Promise<void>;
  }
}
