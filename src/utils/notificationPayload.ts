export type AndroidNotificationPayload = {
  app?: string;
  packageName?: string;
  key?: string;
  postTime?: number;
  title?: string;
  titleBig?: string;
  text?: string;
  subText?: string;
  summaryText?: string;
  bigText?: string;
  extraInfoText?: string;
  groupedMessages?: Array<{
    title?: string;
    text?: string;
  }>;
};

type HeadlessNotificationEvent =
  | AndroidNotificationPayload
  | string
  | {
      notification?: AndroidNotificationPayload | string;
    };

const textFields: Array<keyof AndroidNotificationPayload> = [
  "title",
  "titleBig",
  "text",
  "bigText",
  "summaryText",
  "subText",
  "extraInfoText"
];

function parseJsonNotification(value: unknown): AndroidNotificationPayload | null {
  if (!value) return null;
  if (typeof value === "object") return value as AndroidNotificationPayload;
  if (typeof value !== "string") return null;

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? (parsed as AndroidNotificationPayload) : null;
  } catch {
    return null;
  }
}

export function normalizeNotificationPayload(event: HeadlessNotificationEvent): AndroidNotificationPayload | null {
  if (!event) return null;

  if (typeof event === "object" && "notification" in event) {
    return parseJsonNotification(event.notification);
  }

  return parseJsonNotification(event);
}

export function getNotificationSearchText(notification: AndroidNotificationPayload): string {
  const parts = textFields
    .map((field) => notification[field])
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0);

  notification.groupedMessages?.forEach((message) => {
    if (message.title) parts.push(message.title);
    if (message.text) parts.push(message.text);
  });

  return [...new Set(parts.map((part) => part.trim()))].join(" ");
}
