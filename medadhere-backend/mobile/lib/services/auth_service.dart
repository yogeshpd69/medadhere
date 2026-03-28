import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import '../api_config.dart';

class AuthService {
  static const String tokenKey = "auth_token";
  static const String roleKey = "user_role";
  static const String uidKey = "user_uid";

  /// Performs login and stores the token
  static Future<Map<String, dynamic>> login(String id, String password, String role) async {
    try {
      final response = await http.post(
        Uri.parse(ApiConfig.login),
        headers: {"Content-Type": "application/json"},
        body: jsonEncode({
          "id": id,
          "password": password,
          "role": role,
        }),
      );

      final data = jsonDecode(response.body);

      if (response.statusCode == 200) {
        final prefs = await SharedPreferences.getInstance();
        final token = data['idToken'] ?? data['accessToken'];
        if (token != null) {
          await prefs.setString(tokenKey, token);
        }
        await prefs.setString(roleKey, role);
        if (data['uid'] != null) {
          await prefs.setString(uidKey, data['uid']);
        }
        
        // Register FCM Token asynchronously so it doesn't block the login flow
        FirebaseMessaging.instance.getToken().then((token) {
          if (token != null) {
            updateFCMToken(token);
          }
        }).catchError((fcmError) {
          print("FCM Token Error (expected on some web configs): $fcmError");
        });

        return {"success": true, "data": data};
      } else {
        return {"success": false, "message": data['message'] ?? "Login failed"};
      }
    } catch (e) {
      print("Login Error: $e");
      return {"success": false, "message": "Connection error. Is the server running?"};
    }
  }

  /// Clears stored session
  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
  }

  /// Checks if user is logged in
  static Future<bool> isLoggedIn() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.containsKey(tokenKey);
  }

  /// Gets the stored token
  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(tokenKey);
  }

  /// Gets the stored role
  static Future<String?> getRole() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(roleKey);
  }

  /// Gets the stored UID
  static Future<String?> getUid() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(uidKey);
  }

  /// Updates FCM Token on the backend
  static Future<void> updateFCMToken(String fcmToken) async {
    final token = await getToken();
    if (token == null) return;

    try {
      await http.patch(
        Uri.parse("${ApiConfig.baseUrl}/auth/fcm-token"),
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer $token",
        },
        body: jsonEncode({"fcmToken": fcmToken}),
      );
    } catch (e) {
      print("Failed to sync FCM token: $e");
    }
  }
}
