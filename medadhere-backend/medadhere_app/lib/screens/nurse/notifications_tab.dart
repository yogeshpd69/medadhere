import 'package:flutter/material.dart';
import '../../main.dart';

class NotificationsTab extends StatelessWidget {
  const NotificationsTab({super.key});

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final notifications = [
      _Notif('New Patient Assigned', 'Sita Devi (P004) has been assigned to you by Dr. Sharma', '2 min ago', Icons.person_add, Colors.indigo, false),
      _Notif('Schedule Updated', 'Medication schedule for Hari Krishna (P003) has been updated by Supervisor', '15 min ago', Icons.edit_calendar, Colors.blue, false),
      _Notif('Overdue Alert', 'Metformin dose for Ram Bahadur Thapa (P001) is overdue by 30 min', '45 min ago', Icons.warning_amber_rounded, Colors.red, false),
      _Notif('Shift Reminder', 'Your evening shift starts in 1 hour', '1 hour ago', Icons.access_time_filled, Colors.orange, true),
      _Notif('Report Uploaded', 'Lab report for Gita Sharma (P002) has been uploaded', '3 hours ago', Icons.upload_file, Colors.green, true),
    ];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text('${notifications.where((n) => !n.read).length} ${t('notif.unread')}', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
            TextButton(onPressed: () {}, child: Text(t('notif.mark_all'))),
          ],
        ),
        const SizedBox(height: 8),
        ...notifications.map((n) => _notifCard(n)),
      ],
    );
  }

  Widget _notifCard(_Notif n) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: n.read ? Colors.white : Colors.indigo.shade50,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: n.read ? Colors.grey.shade200 : Colors.indigo.shade200),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(color: n.color.withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
            child: Icon(n.icon, color: n.color, size: 22),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(child: Text(n.title, style: TextStyle(fontWeight: n.read ? FontWeight.w500 : FontWeight.bold, fontSize: 14))),
                    if (!n.read) Container(width: 8, height: 8, decoration: const BoxDecoration(color: Colors.indigo, shape: BoxShape.circle)),
                  ],
                ),
                const SizedBox(height: 4),
                Text(n.body, style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                const SizedBox(height: 6),
                Text(n.time, style: TextStyle(fontSize: 11, color: Colors.grey.shade400)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Notif {
  final String title, body, time;
  final IconData icon;
  final Color color;
  final bool read;
  const _Notif(this.title, this.body, this.time, this.icon, this.color, this.read);
}
