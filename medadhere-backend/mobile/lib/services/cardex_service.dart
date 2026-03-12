import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import '../api_config.dart';
import 'auth_service.dart';

class CardexService {
  /// Fetches the Cardex (Schedule) for a patient. 
  /// Uses nurse or doctor endpoint based on role.
  static Future<Map<String, dynamic>> getPatientCardex(String patientId) async {
    final token = await AuthService.getToken();
    final prefs = (await SharedPreferences.getInstance());
    final role = prefs.getString("user_role");
    
    if (token == null) return {"success": false, "message": "Unauthorized"};

    try {
      // Different roles might have different levels of detail, but for now we use similar data
      final url = role == 'doctor' 
        ? "${ApiConfig.baseUrl}/doctor/schedules/$patientId"
        : "${ApiConfig.baseUrl}/nurse/patients/$patientId/schedule";

      final response = await http.get(
        Uri.parse(url),
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer $token",
        },
      );

      final data = jsonDecode(response.body);
      if (response.statusCode == 200) {
        return {"success": true, "data": data};
      } else {
        return {"success": false, "message": data['message'] ?? "Failed to fetch Cardex"};
      }
    } catch (e) {
      return {"success": false, "message": "Connection error"};
    }
  }
}
