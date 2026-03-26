import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../../locale/app_locale.dart';
import '../../api_config.dart';
import '../../services/auth_service.dart';
import '../../services/patient_service.dart';

class PatientNotificationsTab extends StatefulWidget {
  const PatientNotificationsTab({super.key});

  @override
  State<PatientNotificationsTab> createState() => _PatientNotificationsTabState();
}

class _PatientNotificationsTabState extends State<PatientNotificationsTab> {
  bool _loading = true;
  List<dynamic> _notifications = [];

  @override
  void initState() {
    super.initState();
    _fetchNotifications();
  }

  Future<void> _fetchNotifications() async {
    final token = await AuthService.getToken();
    if (token == null) return;

    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/patient/notifications'),
        headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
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
      case 'dose_reminder': return Icons.medication_rounded;
      case 'adherence_alert': return Icons.warning_amber_rounded;
      case 'appointment': return Icons.calendar_today;
      case 'report_upload': return Icons.upload_file;
      default: return Icons.notifications;
    }
  }

  Color _getColorForType(String? type) {
    switch (type) {
      case 'dose_reminder': return Colors.teal;
      case 'adherence_alert': return Colors.orange;
      case 'appointment': return Colors.purple;
      case 'report_upload': return Colors.blue;
      default: return Colors.teal;
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;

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
                for (var n in _notifications) { 
                  if (n['read'] == false) {
                     await PatientService.markNotificationRead(n['id']);
                  }
                }
                setState(() {
                  for (var n in _notifications) { n['read'] = true; }
                });
              }, 
              child: Text(t('notif.mark_all'), style: const TextStyle(color: Colors.teal))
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
        ..._notifications.map((n) => _notifCard(n)),
      ],
    );
  }

  Widget _notifCard(Map<String, dynamic> n) {
    final bool read = n['read'] ?? false;
    final String title = n['title'] ?? 'Notification';
    final String body = n['body'] ?? '';
    final String time = _formatTime(n['createdAt']);
    final IconData icon = _getIconForType(n['type']);
    final Color color = _getColorForType(n['type']);

    return GestureDetector(
      onTap: () async {
        if (!read && n['id'] != null) {
          final success = await PatientService.markNotificationRead(n['id']);
          if (success && mounted) {
            setState(() { n['read'] = true; });
          }
        }
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: read ? Colors.white : Colors.teal.shade50,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: read ? Colors.grey.shade200 : Colors.teal.shade200),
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
                      Expanded(
                        child: Text(
                          title, 
                          style: TextStyle(fontWeight: read ? FontWeight.w500 : FontWeight.bold, fontSize: 14)
                        ),
                      ),
                      if (!read) Container(width: 8, height: 8, decoration: const BoxDecoration(color: Colors.teal, shape: BoxShape.circle)),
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
      ),
    );
  }
}
