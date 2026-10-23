import { useEffect } from "react";
import { Linking } from "react-native";
import notifee, { EventType } from "@/services/notifeeSafe";
import { APP_SCHEME } from "@/config/appIdentity";

export type DeepLinkAction =
  | { type: "edit"; transactionId: string }
  | { type: "review" }
  | { type: "add" };

export function parseDeepLink(url: string | null): DeepLinkAction | null {
  if (!url) return null;

  try {
    const norm = url.trim().toLowerCase();
    const expectedPrefix = `${APP_SCHEME.toLowerCase()}://`;

    if (!norm.startsWith(expectedPrefix)) {
      return null;
    }

    const rest = norm.slice(expectedPrefix.length);
    const cleanRest = rest.replace(/^\/+/, "");

    if (cleanRest === "add" || cleanRest.startsWith("add?")) {
      return { type: "add" };
    }

    if (cleanRest === "review" || cleanRest.startsWith("review?")) {
      return { type: "review" };
    }

    if (cleanRest.startsWith("edit/")) {
      const rawRest = url.trim().slice(expectedPrefix.length).replace(/^\/+/, "");
      const parts = rawRest.split("/");
      const transactionId = parts.slice(1).join("/").split("?")[0].trim();
      if (transactionId) {
        return { type: "edit", transactionId };
      }
    }

    return null;
  } catch {
    return null;
  }
}

export type DeepLinkHandlerOptions = {
  onEdit?: (transactionId: string) => void;
  onReview?: () => void;
  onAdd?: () => void;
};

export function useDeepLinking(options: DeepLinkHandlerOptions) {
  useEffect(() => {
    const handleUrl = (url: string | null) => {
      const action = parseDeepLink(url);
      if (!action) return;

      if (action.type === "edit" && options.onEdit) {
        options.onEdit(action.transactionId);
      } else if (action.type === "review" && options.onReview) {
        options.onReview();
      } else if (action.type === "add" && options.onAdd) {
        options.onAdd();
      }
    };

    // 1. Initial URL on cold start
    Linking.getInitialURL().then(handleUrl).catch(() => undefined);

    // 2. Event listener for running app
    const subscription = Linking.addEventListener("url", (event) => handleUrl(event.url));

    // 3. Notifee foreground events
    const unsubscribeNotifee = notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.ACTION_PRESS || type === EventType.PRESS) {
        const pressAction = detail.pressAction;
        if (pressAction?.id === "edit" || pressAction?.id === "review") {
          const rawTxId = detail.notification?.data?.transactionId as string;
          if (pressAction.id === "edit" && rawTxId && options.onEdit) {
            options.onEdit(rawTxId);
          } else if (pressAction.id === "review" && options.onReview) {
            options.onReview();
          }
        }
      }
    });

    return () => {
      subscription.remove();
      unsubscribeNotifee();
    };
  }, [options.onEdit, options.onReview, options.onAdd]);
}
