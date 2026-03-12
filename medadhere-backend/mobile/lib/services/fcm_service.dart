import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'auth_service.dart';

/// Centralized FCM service for handling push notifications
class FcmService {
  static final FlutterLocalNotificationsPlugin _localNotifications =
      FlutterLocalNotificationsPlugin();

  /// Initialize local notifications and FCM listeners
  static Future<void> initialize() async {
    // Local Notification channel (Android)
    const androidSettings =
        AndroidInitializationSettings('@mipmap/ic_launcher');
    const initSettings = InitializationSettings(android: androidSettings);
    await _localNotifications.initialize(
      initSettings,
      onDidReceiveNotificationResponse: _onNotificationTap,
    );

    // Create Android notification channel
    const channel = AndroidNotificationChannel(
      'medadhere_channel',
      'MedAdhere Notifications',
      description: 'Dose reminders and alerts',
      importance: Importance.high,
    );
    await _localNotifications
        .resolvePlatformSpecificImplementation<
            AndroidFlutterLocalNotificationsPlugin>()
        ?.createNotificationChannel(channel);

    // Listen to foreground messages
    FirebaseMessaging.onMessage.listen(_showLocalNotification);

    // Handle notification taps when app is in background/terminated
    FirebaseMessaging.onMessageOpenedApp.listen(_handleMessageOpenedApp);

    // Sync token on refresh
    FirebaseMessaging.instance.onTokenRefresh.listen((newToken) async {
      await AuthService.updateFCMToken(newToken);
    });
  }

  /// Show a local notification for a foreground FCM message
  static void _showLocalNotification(RemoteMessage message) {
    final notification = message.notification;
    if (notification == null) return;

    _localNotifications.show(
      notification.hashCode,
      notification.title,
      notification.body,
      const NotificationDetails(
        android: AndroidNotificationDetails(
          'medadhere_channel',
          'MedAdhere Notifications',
          channelDescription: 'Dose reminders and alerts',
          importance: Importance.high,
          priority: Priority.high,
          icon: '@mipmap/ic_launcher',
        ),
      ),
      payload: message.data['route'] ?? '',
    );
  }

  /// Handle notification tap (route to specific screen)
  static void _onNotificationTap(NotificationResponse response) {
    // The payload contains a route like "/nurse/tasks" or "/patient/schedule"
    // Navigation can be handled via a GlobalKey<NavigatorState>
    print('Notification tapped. Payload: ${response.payload}');
  }

  /// Handle when user taps notification while app is in background
  static void _handleMessageOpenedApp(RemoteMessage message) {
    print('App opened from notification: ${message.data}');
  }
}
