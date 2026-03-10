import 'package:flutter/material.dart';
import '../../main.dart';

class TasksTab extends StatelessWidget {
  const TasksTab({super.key});

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final tasks = [
      _Task('Metformin 500mg', 'Ram Bahadur Thapa', '08:00 AM', 'Overdue'),
      _Task('Amlodipine 5mg', 'Gita Sharma', '09:00 AM', 'Pending'),
      _Task('Insulin 10u', 'Hari Krishna', '10:00 AM', 'Pending'),
      _Task('Paracetamol 500mg', 'Sita Devi', '11:00 AM', 'Upcoming'),
      _Task('Omeprazole 20mg', 'Bikram Singh', '12:00 PM', 'Upcoming'),
    ];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: [Colors.indigo.shade500, Colors.indigo.shade700]),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t('tasks.progress'), style: const TextStyle(color: Colors.white70, fontSize: 13)),
                    const SizedBox(height: 8),
                    Text('3 / 8 ${t('tasks.completed')}', style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 12),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: const LinearProgressIndicator(
                        value: 3 / 8,
                        minHeight: 8,
                        backgroundColor: Colors.white24,
                        valueColor: AlwaysStoppedAnimation<Color>(Colors.greenAccent),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 20),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(color: Colors.white.withOpacity(0.2), borderRadius: BorderRadius.circular(16)),
                child: const Text('37.5%', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold)),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),
        ...tasks.map((tk) => _taskCard(context, tk, t)),
      ],
    );
  }

  Widget _taskCard(BuildContext context, _Task tk, String Function(String) t) {
    Color statusColor;
    IconData statusIcon;
    String statusLabel;
    switch (tk.status) {
      case 'Overdue':
        statusColor = Colors.red;
        statusIcon = Icons.error_outline;
        statusLabel = t('tasks.overdue');
        break;
      case 'Pending':
        statusColor = Colors.orange;
        statusIcon = Icons.access_time;
        statusLabel = t('nurse.pending');
        break;
      default:
        statusColor = Colors.blue;
        statusIcon = Icons.schedule;
        statusLabel = t('tasks.upcoming');
    }

    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: statusColor.withOpacity(0.3)),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(color: statusColor.withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
              child: Icon(statusIcon, color: statusColor),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(tk.medication, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                  const SizedBox(height: 2),
                  Text(tk.patient, style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Icon(Icons.schedule, size: 13, color: Colors.grey.shade500),
                      const SizedBox(width: 4),
                      Text(tk.time, style: TextStyle(fontSize: 12, color: Colors.grey.shade500)),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(color: statusColor.withOpacity(0.1), borderRadius: BorderRadius.circular(6)),
                        child: Text(statusLabel, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: statusColor)),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.green,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  SnackBar(content: Text('${tk.medication} — ${t('nurse.dose_logged')} ${tk.patient}'), backgroundColor: Colors.green),
                );
              },
              child: Text(t('nurse.log'), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      ),
    );
  }
}

class _Task {
  final String medication, patient, time, status;
  const _Task(this.medication, this.patient, this.time, this.status);
}
