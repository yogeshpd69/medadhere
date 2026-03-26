import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';

class CacheService {
  /// Save data to cache with a specified Time-To-Live (TTL).
  /// [data] must be JSON encodable (Map, List, String, int, etc).
  static Future<void> cache(String key, dynamic data, {Duration ttl = const Duration(minutes: 10)}) async {
    final prefs = await SharedPreferences.getInstance();
    final expiry = DateTime.now().add(ttl).millisecondsSinceEpoch;
    
    final payload = jsonEncode({
      'expiry': expiry,
      'data': data,
    });
    
    await prefs.setString('cache_$key', payload);
  }

  /// Retrieve data from cache.
  /// Returns null if the cache entry does not exist or has expired.
  static Future<dynamic> get(String key) async {
    final prefs = await SharedPreferences.getInstance();
    final payloadStr = prefs.getString('cache_$key');
    
    if (payloadStr == null) return null;

    try {
      final payload = jsonDecode(payloadStr);
      final expiry = payload['expiry'] as int;
      
      if (DateTime.now().millisecondsSinceEpoch > expiry) {
        // Cache expired, clean it up and return null
        await prefs.remove('cache_$key');
        return null;
      }
      
      return payload['data'];
    } catch (e) {
      // If parsing fails, clean it up
      await prefs.remove('cache_$key');
      return null;
    }
  }

  /// Manually remove an entry from the cache.
  static Future<void> invalidate(String key) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('cache_$key');
  }

  /// Clear all cached entries (useful on logout).
  static Future<void> clearAll() async {
    final prefs = await SharedPreferences.getInstance();
    final keys = prefs.getKeys().where((k) => k.startsWith('cache_')).toList();
    for (String key in keys) {
      await prefs.remove(key);
    }
  }
}
