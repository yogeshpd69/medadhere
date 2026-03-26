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

  /// Nurse: Log a dose administration
  static Future<Map<String, dynamic>> logDose({
    required String patientId,
    required String scheduleId,
    required String doseId,
    required String status,
  }) async {
    final token = await AuthService.getToken();
    if (token == null) return {"success": false, "message": "Unauthorized"};

    try {
      final response = await http.post(
        Uri.parse("${ApiConfig.baseUrl}/nurse/doses/log"),
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer $token",
        },
        body: jsonEncode({
          "patientId": patientId,
          "scheduleId": scheduleId,
          "doseId": doseId,
          "status": status,
        }),
      );
      final data = jsonDecode(response.body);
      return {"success": response.statusCode == 200, "message": data['message'] ?? "Error"};
    } catch (e) {
      return {"success": false, "message": "Connection error"};
    }
  }

  /// Doctor: Delete a specific medication dose from a schedule
  static Future<Map<String, dynamic>> deleteMedicationDose(String scheduleId, String doseId) async {
    final token = await AuthService.getToken();
    if (token == null) return {"success": false, "message": "Unauthorized"};

    try {
      final response = await http.delete(
        Uri.parse("${ApiConfig.baseUrl}/doctor/schedules/$scheduleId/doses/$doseId"),
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer $token",
        },
      );
      final data = jsonDecode(response.body);
      return {"success": response.statusCode == 200, "message": data['message'] ?? "Error"};
    } catch (e) {
      return {"success": false, "message": "Connection error"};
    }
  }

  /// Doctor: Add a new medication order (creates a schedule)
  static Future<Map<String, dynamic>> addMedicationOrder({
    required String patientId,
    required List<Map<String, dynamic>> medications, // List of {name, dosage, route, instructions, durationDays}
    String? diagnosis,
    String? diet,
    String? specialAdvice,
  }) async {
    final token = await AuthService.getToken();
    if (token == null) return {"success": false, "message": "Unauthorized"};

    try {
      final response = await http.post(
        Uri.parse("${ApiConfig.baseUrl}/doctor/schedules"),
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer $token",
        },
        body: jsonEncode({
          "patientId": patientId,
          "diagnosis": diagnosis,
          "diet": diet,
          "specialAdvice": specialAdvice,
          "doses": medications.map((m) => {
            "medicineName": m['name'],
            "dosage": m['dosage'],
            "route": m['route'],
            "instructions": m['instructions'],
            "durationDays": m['durationDays'],
            "dateStarted": DateTime.now().toString().split(' ')[0],
          }).toList()
        }),
      );
      final data = jsonDecode(response.body);
      return {"success": response.statusCode == 201, "message": data['message'] ?? "Error"};
    } catch (e) {
      return {"success": false, "message": "Connection error"};
    }
  }
}
