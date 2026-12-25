import {
  isNativeApp,
  nativePermission,
  nativeRequestPermission,
  reminderId,
} from "./native-notify";

const SW_URL = "/notify-sw.js";

export function notificationsSupported() {
  if (isNativeApp()) return true;
  return typeof window !== "undefined" && "Notification" in window;
}

export function notificationPermission(): NotificationPermission | "unsupported" {
  return notificationsSupported() ? Notification.permission : "unsupported";
}

async function getRegistration() {
  if (!("serviceWorker" in navigator)) return undefined;
  try {
    return (
      (await navigator.serviceWorker.getRegistration(SW_URL)) ??
      (await navigator.serviceWorker.register(SW_URL, { scope: "/" }))
    );
  } catch {
    return undefined;
  }
}

/** Like notificationPermission, but asks the Android app shell when running inside it. */
export async function getPermission(): Promise<NotificationPermission | "unsupported"> {
  return isNativeApp() ? nativePermission() : notificationPermission();
}

export type EnableResult = NotificationPermission | "unsupported" | "open-in-new-tab";

/** Inside the editor preview (an embedded frame) browsers silently refuse the permission prompt. */
export function inFrame() {
  try {
    return window.top !== window.self;
  } catch {
    return true;
  }
}

export async function enableNotifications(): Promise<EnableResult> {
  if (isNativeApp()) return nativeRequestPermission();
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission === "default" && inFrame()) return "open-in-new-tab";
  const result = await Notification.requestPermission();
  if (result === "granted") await getRegistration();
  return result;
}

export async function showNotification(
  title: string,
  body: string,
  url = "/today",
  sticky = false,
) {
  if (isNativeApp()) {
    const LN = (
      window as unknown as {
        Capacitor: {
          Plugins: {
            LocalNotifications: { schedule(o: { notifications: unknown[] }): Promise<unknown> };
          };
        };
      }
    ).Capacitor.Plugins.LocalNotifications;
    try {
      await LN.schedule({
        notifications: [
          {
            id: reminderId(`now:${url}:${title}`),
            title,
            body,
            smallIcon: "ic_stat_sabr",
            iconColor: "#1D9E75",
            extra: { url },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }
  if (!notificationsSupported() || Notification.permission !== "granted") return false;
  const reg = await getRegistration();
  const options: NotificationOptions = {
    body,
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
    data: { url },
    tag: url,
    requireInteraction: sticky,
  };
  try {
    if (reg) await reg.showNotification(title, options);
    else new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}
