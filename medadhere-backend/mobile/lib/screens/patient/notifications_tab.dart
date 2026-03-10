import 'package:flutter/material.dart';
import '../../main.dart';

class PatientNotificationsTab extends StatelessWidget {
  const PatientNotificationsTab({super.key});

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final notifications = [
      _Notif('Dose Reminder', 'Insulin 10 units — take before dinner at 8:00 PM', '5 min ago', Icons.medication_rounded, Colors.teal, false),
      _Notif('New Report', 'Blood test results uploaded by Dr. Sharma', '1 hour ago', Icons.upload_file, Colors.blue, false),
      _Notif('Adherence Alert', 'You missed Metformin yesterday. Try to stay consistent!', '3 hours ago', Icons.warning_amber_rounded, Colors.orange, false),
      _Notif('Appointment', 'Follow-up with Dr. Sharma on March 12 at 10 AM', '1 day ago', Icons.calendar_today, Colors.purple, true),
      _Notif('Welcome', 'Welcome to MedAdhere! Your profile is set up.', '2 days ago', Icons.waving_hand, Colors.green, true),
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
        color: n.read ? Colors.white : Colors.teal.shade50,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: n.read ? Colors.grey.shade200 : Colors.teal.shade200),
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
                    if (!n.read) Container(width: 8, height: 8, decoration: const BoxDecoration(color: Colors.teal, shape: BoxShape.circle)),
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
