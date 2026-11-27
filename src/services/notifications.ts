import { WasteRecord } from '../types';

export type BrowserNotificationPermission = NotificationPermission | 'unsupported';

export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): BrowserNotificationPermission {
  if (!isNotificationSupported()) return 'unsupported';
  return window.Notification.permission;
}

export async function requestNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (!isNotificationSupported()) return 'unsupported';
  if (window.Notification.permission === 'granted') return 'granted';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return window.Notification.permission;
  }
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseTimeToMinutes(timeStr: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return 18 * 60;
  const hours = Math.min(23, Math.max(0, Number(match[1])));
  const minutes = Math.min(59, Math.max(0, Number(match[2])));
  return hours * 60 + minutes;
}

export function formatTimeDisplay(timeStr: string): string {
  const match = /^(\d{2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return '6:00 PM';
  const hours24 = Number(match[1]);
  const minutes = match[2];
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${minutes} ${period}`;
}

export function computeTodayGoalProgress(
  records: WasteRecord[],
  identifyTarget: number,
  recycleTarget: number
): { identifiedToday: number; recycledToday: number; identifyTarget: number; recycleTarget: number } {
  const todayKey = new Date().toDateString();
  const todayUserRecords = records.filter(
    (r) => !r.isSample && new Date(r.createdAt).toDateString() === todayKey
  );
  return {
    identifiedToday: todayUserRecords.length,
    recycledToday: todayUserRecords.filter((r) => r.recyclable).length,
    identifyTarget: Math.max(1, identifyTarget || 5),
    recycleTarget: Math.max(1, recycleTarget || 3),
  };
}

export function sendDailyGoalNotification(params: {
  appName: string;
  identifiedToday: number;
  identifyTarget: number;
  recycledToday: number;
  recycleTarget: number;
  isTest?: boolean;
  onFocusClick?: () => void;
}): boolean {
  if (!isNotificationSupported() || window.Notification.permission !== 'granted') {
    return false;
  }

  const {
    appName,
    identifiedToday,
    identifyTarget,
    recycledToday,
    recycleTarget,
    isTest = false,
    onFocusClick,
  } = params;

  const bothMet = identifiedToday >= identifyTarget && recycledToday >= recycleTarget;
  const title = isTest
    ? `${appName} — Test Daily Goal Reminder`
    : bothMet
      ? `${appName} — Daily Waste Goal Complete!`
      : `${appName} — Daily Waste & Recycling Check-In`;

  const body = bothMet
    ? `Great work today! You identified ${identifiedToday}/${identifyTarget} items and sorted ${recycledToday}/${recycleTarget} recyclables.`
    : `Today's progress: ${identifiedToday}/${identifyTarget} items identified and ${recycledToday}/${recycleTarget} recyclables sorted. Open EcoSmart AI to log your next item.`;

  try {
    const notification = new window.Notification(title, {
      body,
      tag: isTest ? `ecosmart-test-${Date.now()}` : `ecosmart-daily-goal-${getLocalDateKey()}`,
      requireInteraction: false,
    });

    notification.onclick = () => {
      try {
        window.focus();
        onFocusClick?.();
      } finally {
        notification.close();
      }
    };

    return true;
  } catch {
    return false;
  }
}
