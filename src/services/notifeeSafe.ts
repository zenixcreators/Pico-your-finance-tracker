let realNotifee: any = null;
let loadError: any = null;

try {
  const notifeeModule = require("@notifee/react-native");
  if (notifeeModule && (notifeeModule.default || typeof notifeeModule === "function")) {
    realNotifee = notifeeModule.default || notifeeModule;
  }
} catch (e) {
  realNotifee = null;
  loadError = e;
}

if (!realNotifee && __DEV__) {
  console.warn("[notifeeSafe] Failed to load @notifee/react-native:", String(loadError || "Module default export unavailable"));
}

export const AndroidImportance = {
  HIGH: 4,
  DEFAULT: 3,
  LOW: 2,
  MIN: 1,
  NONE: 0,
};

export const AndroidGroupAlertBehavior = {
  ALL: 0,
  SUMMARY: 1,
  CHILDREN: 2,
};

export const EventType = {
  UNKNOWN: -1,
  DISMISSED: 0,
  PRESS: 1,
  ACTION_PRESS: 2,
  DELIVERED: 3,
  APP_BLOCKED: 4,
  CHANNEL_BLOCKED: 5,
  CHANNEL_GROUP_BLOCKED: 6,
  TRIGGER_NOTIFICATION_CREATED: 7,
};

export const safeNotifee = {
  createChannel: async (channel: any): Promise<any> => {
    if (realNotifee && typeof realNotifee.createChannel === "function") {
      return realNotifee.createChannel(channel);
    }
  },
  deleteChannel: async (channelId: string): Promise<any> => {
    if (realNotifee && typeof realNotifee.deleteChannel === "function") {
      return realNotifee.deleteChannel(channelId);
    }
  },
  getChannel: async (channelId: string): Promise<any> => {
    if (realNotifee && typeof realNotifee.getChannel === "function") {
      return realNotifee.getChannel(channelId);
    }
    return { blocked: false };
  },
  displayNotification: async (notification: any): Promise<any> => {
    if (realNotifee && typeof realNotifee.displayNotification === "function") {
      return realNotifee.displayNotification(notification);
    }
  },
  cancelNotification: async (notificationId: string): Promise<any> => {
    if (realNotifee && typeof realNotifee.cancelNotification === "function") {
      return realNotifee.cancelNotification(notificationId);
    }
  },
  requestPermission: async (options?: any): Promise<any> => {
    if (realNotifee && typeof realNotifee.requestPermission === "function") {
      return realNotifee.requestPermission(options);
    }
    return { authorizationStatus: 1 };
  },
  onBackgroundEvent: (observer: (event: any) => Promise<void>): void => {
    if (realNotifee && typeof realNotifee.onBackgroundEvent === "function") {
      realNotifee.onBackgroundEvent(observer);
    }
  },
  onForegroundEvent: (observer: (event: any) => void): (() => void) => {
    if (realNotifee && typeof realNotifee.onForegroundEvent === "function") {
      return realNotifee.onForegroundEvent(observer);
    }
    return () => {};
  },
};

export default safeNotifee;
