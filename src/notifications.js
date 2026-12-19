import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

export async function setupNotifications() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'StudyNest reminders',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') status = (await Notifications.requestPermissionsAsync()).status;
    return status === 'granted';
  } catch (e) { return false; }
}

export async function scheduleAt(date, title, body) {
  try {
    if (date.getTime() <= Date.now() + 5000) return null;
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: 'default' },
    });
  } catch (e) { return null; }
}

// day: 0 = Monday ... 6 = Sunday. Reminds 10 minutes before the class every week.
export async function scheduleWeekly(day, time, title, body) {
  try {
    const [h, m] = time.split(':').map(Number);
    let total = h * 60 + m - 10;
    if (total < 0) total = 0;
    return await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: ((day + 1) % 7) + 1, // Expo: 1 = Sunday
        hour: Math.floor(total / 60),
        minute: total % 60,
        channelId: 'default',
      },
    });
  } catch (e) { return null; }
}

export async function cancelNotif(id) {
  if (!id) return;
  try { await Notifications.cancelScheduledNotificationAsync(id); } catch (e) {}
}
