import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../../locale/app_locale.dart';
import '../../api_config.dart';
import '../../services/auth_service.dart';
import '../../services/cache_service.dart';

class StaffNotificationsTab extends StatefulWidget {
  const StaffNotificationsTab({super.key});

  @override
  State<StaffNotificationsTab> createState() => _StaffNotificationsTabState();
}

class _StaffNotificationsTabState extends State<StaffNotificationsTab> {
  bool _loading = true;
  List<dynamic> _notifications = [];
  String _role = 'nurse';

  @override
  void initState() {
    super.initState();
    _fetchNotifications();
  }

  Future<void> _fetchNotifications() async {
    final token = await AuthService.getToken();
    final role = await AuthService.getRole() ?? 'nurse';
    if (token == null) return;

    final cacheKey = 'notifs_$role';

    // 1. Try to load from cache first
    final cachedData = await CacheService.get(cacheKey);
    if (cachedData != null && mounted) {
      setState(() {
        _notifications = cachedData['notifications'] ?? [];
        _loading = false;
      });
    }

    try {
      if (mounted) setState(() => _role = role);
      // Currently doctors and nurses share similar Notification flows, default to nurse if not specified
      final endpoint = role == 'doctor' ? '/doctor/notifications' : '/nurse/notifications';
      
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}$endpoint'),
        headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        
        // Update cache
        await CacheService.cache(cacheKey, data, ttl: const Duration(minutes: 5));

        if (mounted) {
          setState(() {
            _notifications = data['notifications'] ?? [];
            _loading = false;
          });
        }
      } else {
        if (mounted) setState(() => _loading = false);
      }
    } catch (e) {
      print('Error fetching notifications: $e');
      if (mounted) setState(() => _loading = false);
    }
  }

  // Parse relative time or just return simple formatted date
  String _formatTime(String? isoString) {
    if (isoString == null) return 'Just now';
    try {
      final date = DateTime.parse(isoString).toLocal();
      final diff = DateTime.now().difference(date);
      if (diff.inMinutes < 60) return '${diff.inMinutes} min ago';
      if (diff.inHours < 24) return '${diff.inHours} hours ago';
      return '${diff.inDays} days ago';
    } catch (e) {
      return '';
    }
  }

  IconData _getIconForType(String? type) {
    switch (type) {
      case 'emergency': return Icons.warning_amber_rounded;
      case 'assignment': return Icons.person_add;
      case 'schedule_update': return Icons.edit_calendar;
      case 'report_upload': return Icons.upload_file;
      default: return Icons.notifications;
    }
  }

  Color _getColorForType(String? type, Color defaultColor) {
    switch (type) {
      case 'emergency': return Colors.red;
      case 'assignment': return Colors.green;
      case 'schedule_update': return Colors.blue;
      case 'report_upload': return Colors.orange;
      default: return defaultColor;
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final primaryColor = _role == 'doctor' ? Colors.deepOrange : Colors.indigo;

    if (_loading) return const Center(child: CircularProgressIndicator());

    final unreadCount = _notifications.where((n) => n['read'] == false).length;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('$unreadCount ${t('notif.unread')}', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
            TextButton(
              onPressed: () async {
                final token = await AuthService.getToken();
                if (token != null) {
                  final endpoint = _role == 'doctor' ? '/doctor/notifications/read' : '/nurse/notifications/read';
                  try {
                    await http.patch(
                      Uri.parse('${ApiConfig.baseUrl}$endpoint'),
                      headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
                    );
                    // Re-fetch from server so read state persists across navigation
                    await _fetchNotifications();
                  } catch (e) {
                    print('Error marking read: $e');
                    // Fallback to local state update if server call fails
                    if (mounted) {
                      setState(() {
                        for (var n in _notifications) { n['read'] = true; }
                      });
                    }
                  }
                }
              }, 
              child: Text(t('notif.mark_all'), style: TextStyle(color: primaryColor))
            ),
          ],
        ),
        const SizedBox(height: 8),
        if (_notifications.isEmpty)
          Center(
            child: Padding(
              padding: const EdgeInsets.all(32.0),
              child: Text("No notifications", style: TextStyle(color: Colors.grey.shade500)),
            )
          ),
        ..._notifications.map((n) => _notifCard(n, primaryColor)),
      ],
    );
  }

  Widget _notifCard(Map<String, dynamic> n, MaterialColor primaryColor) {
    final bool read = n['read'] ?? false;
    final String title = n['title'] ?? 'Notification';
    final String body = n['body'] ?? '';
    final String time = _formatTime(n['createdAt']);
    final IconData icon = _getIconForType(n['type']);
    final Color color = _getColorForType(n['type'], primaryColor);

    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        // Note: checking primaryColor to adjust shade appropriately
        color: read ? Colors.white : (primaryColor == Colors.indigo ? Colors.indigo.shade50 : Colors.deepOrange.shade50),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: read ? Colors.grey.shade200 : (primaryColor == Colors.indigo ? Colors.indigo.shade200 : Colors.deepOrange.shade200)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(color: color.withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
            child: Icon(icon, color: color, size: 22),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text(title, style: TextStyle(fontWeight: read ? FontWeight.w500 : FontWeight.bold, fontSize: 14))),
                    if (!read) Container(width: 8, height: 8, decoration: BoxDecoration(color: primaryColor, shape: BoxShape.circle)),
                  ],
                ),
                const SizedBox(height: 4),
                Text(body, style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                const SizedBox(height: 6),
                Text(time, style: TextStyle(fontSize: 11, color: Colors.grey.shade400)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
