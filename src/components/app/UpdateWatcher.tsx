import { useEffect } from "react";
import { toast } from "sonner";
import { whenAppReady } from "@/lib/app-ready";
import { saveUpdate } from "@/lib/update-state";
import { canSelfUpdate, checkForUpdate, startUpdate, updateMessage } from "@/lib/updates";

const CHECKED = "sabr-update-checked";
const NOTIFIED = "sabr-update-notified";
const EVERY_MS = 12 * 3600 * 1000;

/** In the Android app: quietly look for a newer release when it opens, at most twice a day. */
export function UpdateWatcher() {
  useEffect(() => {
    if (!canSelfUpdate()) return;
    let cancelled = false;
    void (async () => {
      try {
        const last = Number(localStorage.getItem(CHECKED) ?? 0);
        if (Date.now() - last < EVERY_MS) return;
        const info = await checkForUpdate();
        if (cancelled) return;
        localStorage.setItem(CHECKED, String(Date.now()));
        saveUpdate(info);
        if (!info || localStorage.getItem(NOTIFIED) === String(info.build)) return;
        localStorage.setItem(NOTIFIED, String(info.build));
        whenAppReady(() => {
          toast(`Sabr ${info.version} is ready`, {
            duration: 20000,
            action: {
              label: "Update",
              onClick: () => {
                const id = toast.loading("Downloading the update…");
                void startUpdate(info).then((outcome) => {
                  const { text, error } = updateMessage(outcome);
                  if (error) toast.error(text, { id });
                  else toast(text, { id });
                });
              },
            },
          });
        });
      } catch {
        // Offline or rate limited: try again next time the app opens.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return null;
}
