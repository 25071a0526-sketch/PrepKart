import { Platform } from 'react-native';
import { nextReminderDate } from './dates';

export { nextReminderDate };

export async function requestNotificationPermission() {
  if (Platform.OS === 'web') return false;
  try {
    const Notifications = require('expo-notifications');
    const { status: existing } = await Notifications.getPermissionsAsync();
    if (existing === 'granted') return true;
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (e) {
    return false;
  }
}

export async function syncDailyReminder(reminder, solvedToday) {
  if (Platform.OS === 'web') return;
  try {
    const Notifications = require('expo-notifications');
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of scheduled) {
      if (n.content?.data?.kind === 'prepkart-daily') {
        await Notifications.cancelScheduledNotificationAsync(n.identifier);
      }
    }
    if (!reminder?.enabled) return;
    const ok = await requestNotificationPermission();
    if (!ok) return;
    const date = nextReminderDate(reminder.hour, reminder.minute, solvedToday);
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Keep your PrepKart streak alive',
        body: 'Solve 1 DSA problem today to maintain your streak.',
        data: { kind: 'prepkart-daily' },
      },
      trigger: { type: 'date', date },
    });
  } catch (e) {}
}
