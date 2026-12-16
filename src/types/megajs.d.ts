// Minimal types for the parts of the Mega library Sabrmark uses (its own types don't load here).
declare module "megajs/dist/main.browser-es.mjs" {
  export interface MegaNode {
    name: string;
    directory: boolean;
    timestamp?: number;
    children?: MegaNode[];
    mkdir(name: string): Promise<MegaNode>;
    upload(opts: { name: string; size: number }, source: string): { complete: Promise<MegaNode> };
    downloadBuffer(opts: object): Promise<Uint8Array>;
  }
  export class Storage {
    constructor(opts: { email: string; password: string; secondFactorCode?: string });
    ready: Promise<Storage>;
    root: MegaNode;
    close(): Promise<void>;
  }
}
