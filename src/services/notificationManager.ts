import { DeviceEventEmitter } from "react-native";
import notifee, {
  AndroidImportance,
  AndroidGroupAlertBehavior,
  EventType,
} from "./notifeeSafe";
import { Transaction, transactionRepository } from "@/state/transactionRepository";
import { recordMerchantUsage } from "@/state/merchantMemory";
import { pushWidgetPayload } from "@/widgets/pushWidgetPayload";
import { APP_SCHEME } from "@/config/appIdentity";

export const CHANNEL_PENDING = "pico_pending_v2";
export const CHANNEL_SUMMARY = "payment_summary";
export const CHANNEL_UNDO = "undo_notifications";
export const GROUP_KEY_PENDING = "com.moneyos.pico.PENDING_GROUP";
export const MAX_ACTIVE_PENDING_NOTIFICATIONS = 40;

export async function initNotificationChannels(): Promise<void> {
  if (__DEV__) console.log("[Notifier] channels start");

  try {
    await notifee.deleteChannel("pending_payments");
  } catch {
    // ignore if old channel does not exist
  }

  try {
    await notifee.createChannel({
      id: CHANNEL_PENDING,
      name: "Pending payments",
      importance: AndroidImportance.HIGH,
      sound: "default",
      vibration: true,
      vibrationPattern: [300, 500],
    });

    await notifee.createChannel({
      id: CHANNEL_SUMMARY,
      name: "Payment summary",
      importance: AndroidImportance.DEFAULT,
    });

    await notifee.createChannel({
      id: CHANNEL_UNDO,
      name: "Undo",
      importance: AndroidImportance.LOW,
    });

    if (__DEV__) console.log("[Notifier] channels done");
  } catch (e) {
    if (__DEV__) console.warn("[Notifier] Failed to create notification channels:", String(e));
  }
}

export async function checkNotificationChannelStatus(): Promise<{
  pendingBlocked: boolean;
  summaryBlocked: boolean;
}> {
  try {
    const pendingChannel = await notifee.getChannel(CHANNEL_PENDING);
    const summaryChannel = await notifee.getChannel(CHANNEL_SUMMARY);
    return {
      pendingBlocked: Boolean(pendingChannel?.blocked),
      summaryBlocked: Boolean(summaryChannel?.blocked),
    };
  } catch {
    return { pendingBlocked: false, summaryBlocked: false };
  }
}

export function formatRupeeAmount(amount: number): string {
  const rounded = Math.round(Number(amount) || 0);
  return `₹${new Intl.NumberFormat("en-IN").format(rounded)}`;
}

export async function postPendingPaymentNotification(tx: Transaction): Promise<void> {
  if (__DEV__) console.log("[Notifier] postPendingPaymentNotification called");
  await initNotificationChannels();

  const formattedAmount = formatRupeeAmount(tx.amount);
  const merchantClean = tx.merchant || "Payment";

  const notifId = `pending_${tx.id}`;

  if (__DEV__) console.log("[Notifier] displayNotification start");
  try {
    await notifee.displayNotification({
      id: notifId,
      title: `Detected ${formattedAmount}`,
      body: `${merchantClean} · tap to confirm`,
      android: {
        channelId: CHANNEL_PENDING,
        groupId: GROUP_KEY_PENDING,
        ongoing: true,
        autoCancel: false,
        color: "#1A73E8",
        pressAction: {
          id: "default",
          launchActivity: "default",
        },
        actions: [
          {
            title: "Confirm",
            pressAction: { id: "confirm" },
          },
          {
            title: "Edit",
            pressAction: {
              id: "edit",
              launchActivity: "default",
              mainComponent: "main",
            },
          },
          {
            title: "Discard",
            pressAction: { id: "discard" },
          },
        ],
      },
      data: {
        transactionId: tx.id,
        deepLink: `${APP_SCHEME}://edit/${tx.id}`,
      },
    });
    if (__DEV__) console.log("[Notifier] displayNotification success");
  } catch (e) {
    if (__DEV__) console.warn("[Notifier] displayNotification error:", String(e));
    throw e;
  }

  await updateSummaryNotification();
}

export async function updateSummaryNotification(): Promise<void> {
  const all = await transactionRepository.getAll();
  const pending = all.filter((t) => t.status === "pending");

  if (pending.length === 0) {
    await notifee.cancelNotification("summary_pending");
    return;
  }

  const pendingTotal = pending.reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const formattedTotal = formatRupeeAmount(pendingTotal);

  await notifee.displayNotification({
    id: "summary_pending",
    title: `${pending.length} ${pending.length === 1 ? "payment" : "payments"} · ${formattedTotal} pending`,
    body: "Not counted in your spending until confirmed",
    android: {
      channelId: CHANNEL_SUMMARY,
      groupId: GROUP_KEY_PENDING,
      groupSummary: true,
      groupAlertBehavior: AndroidGroupAlertBehavior.SUMMARY,
      ongoing: true,
      autoCancel: false,
      color: "#1A73E8",
      actions: [
        {
          title: "Confirm all",
          pressAction: { id: "confirm_all" },
        },
        {
          title: "Review",
          pressAction: {
            id: "review",
            launchActivity: "default",
            mainComponent: "main",
          },
        },
      ],
    },
    data: {
      deepLink: `${APP_SCHEME}://review`,
    },
  });
}

export async function reconcilePendingNotifications(): Promise<void> {
  const all = await transactionRepository.getAll();
  const pending = all.filter((t) => t.status === "pending");

  // Respect active notification cap (max 40 pending posted, newest first)
  const cappedPending = pending.slice(0, MAX_ACTIVE_PENDING_NOTIFICATIONS);

  for (const tx of cappedPending) {
    await postPendingPaymentNotification(tx);
  }

  await updateSummaryNotification();
}

export async function handleNotificationAction(actionId: string, transactionId?: string): Promise<void> {
  if (actionId === "confirm" && transactionId) {
    const txs = await transactionRepository.getAll();
    const tx = txs.find((t) => t.id === transactionId);
    if (tx) {
      if (tx.status === "confirmed") {
        return;
      }
      await transactionRepository.mutateStatus(transactionId, "confirmed", "notification");
      const updatedTx = (await transactionRepository.getAll()).find((t) => t.id === transactionId);
      if (updatedTx) {
        if (updatedTx.merchant && updatedTx.categoryId) {
          await recordMerchantUsage(updatedTx.merchant, updatedTx.categoryId, updatedTx.paymentApp);
        }
        DeviceEventEmitter.emit("pico:transactionAdded", updatedTx);
      }
      await notifee.cancelNotification(`pending_${transactionId}`);
      await updateSummaryNotification();
      await pushWidgetPayload().catch(() => undefined);
    }
  } else if (actionId === "discard" && transactionId) {
    const txs = await transactionRepository.getAll();
    const tx = txs.find((t) => t.id === transactionId);
    if (tx) {
      await transactionRepository.mutateStatus(transactionId, "discarded", "notification");
      await notifee.cancelNotification(`pending_${transactionId}`);
      await updateSummaryNotification();
      await pushWidgetPayload().catch(() => undefined);

      await notifee.displayNotification({
        id: `undo_${transactionId}`,
        title: `Discarded ${formatRupeeAmount(tx.amount)} to ${tx.merchant}`,
        body: "Tap Undo to restore",
        android: {
          channelId: CHANNEL_UNDO,
          autoCancel: true,
          actions: [
            {
              title: "Undo",
              pressAction: { id: "undo" },
            },
          ],
        },
        data: { transactionId },
      });
    }
  } else if (actionId === "undo" && transactionId) {
    await transactionRepository.mutateStatus(transactionId, "pending", "ui");
    await notifee.cancelNotification(`undo_${transactionId}`);
    const txs = await transactionRepository.getAll();
    const tx = txs.find((t) => t.id === transactionId);
    if (tx) {
      await postPendingPaymentNotification(tx);
    }
    await pushWidgetPayload().catch(() => undefined);
  } else if (actionId === "confirm_all") {
    const txs = await transactionRepository.getAll();
    const pending = txs.filter((t) => t.status === "pending");

    const hardFlags = new Set(["CONFIDENCE_TOO_LOW", "AMOUNT_AMBIGUOUS", "POSSIBLE_DUPLICATE"]);

    for (const tx of pending) {
      const hasHardFlag = tx.reasons?.some((r) => hardFlags.has(r));
      if (!hasHardFlag) {
        await transactionRepository.mutateStatus(tx.id, "confirmed", "notification");
        await notifee.cancelNotification(`pending_${tx.id}`);
        if (tx.merchant && tx.categoryId) {
          await recordMerchantUsage(tx.merchant, tx.categoryId, tx.paymentApp);
        }
      }
    }

    await updateSummaryNotification();
    await pushWidgetPayload().catch(() => undefined);
  }
}

// Background Event Listener
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.ACTION_PRESS && detail.pressAction) {
    const actionId = detail.pressAction.id;
    const txId = detail.notification?.data?.transactionId as string | undefined;
    await handleNotificationAction(actionId, txId);
  } else if (type === EventType.DISMISSED) {
    // Swipe-away NEVER confirms. Re-post or reconcile once.
    await reconcilePendingNotifications();
  }
});
