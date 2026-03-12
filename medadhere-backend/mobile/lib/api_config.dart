import 'package:flutter/foundation.dart' show kIsWeb;

class ApiConfig {
  // Use 192.168.10.104 for mobile; localhost for web
  static const String baseUrl = kIsWeb 
    ? "http://127.0.0.1:5000" 
    : "http://192.168.10.104:5000"; // Use your local IP here for physical devices
  
  // Endpoints
  static const String login = "$baseUrl/auth/login";
  static const String profile = "$baseUrl/auth/profile";
}
