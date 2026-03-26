import 'dart:convert';
import 'package:http/http.dart' as http;
import '../api_config.dart';
import 'auth_service.dart';

class PatientService {
  /// Triggers an Emergency SOS alert to staff
  static Future<Map<String, dynamic>> triggerEmergency() async {
    final token = await AuthService.getToken();
    if (token == null) return {"success": false, "message": "Unauthorized"};

    try {
      final response = await http.post(
        Uri.parse("${ApiConfig.baseUrl}/patient/emergency"),
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer $token",
        },
      );

      final data = jsonDecode(response.body);
      if (response.statusCode == 200) {
        return {"success": true, "message": data['message']};
      } else {
        return {"success": false, "message": data['message'] ?? "Failed to trigger SOS"};
      }
    } catch (e) {
      return {"success": false, "message": "Connection error"};
    }
  }
  /// Marks a notification as read
  static Future<bool> markNotificationRead(String notifId) async {
    final token = await AuthService.getToken();
    if (token == null) return false;
    try {
      final response = await http.patch(
        Uri.parse("${ApiConfig.baseUrl}/patient/notifications/$notifId/read"),
        headers: {"Authorization": "Bearer $token"},
      );
      return response.statusCode == 200;
    } catch (e) {
      return false;
    }
  }
}
