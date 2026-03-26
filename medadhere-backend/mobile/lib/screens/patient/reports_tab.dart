import 'package:flutter/material.dart';
import '../../locale/app_locale.dart';

class ReportsTab extends StatelessWidget {
  const ReportsTab({super.key});

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final reports = [
      _Report('Blood Test Results', 'Dr. Sharma', '2026-03-08', 'Lab Report', Icons.science, Colors.blue),
      _Report('X-Ray Report', 'Dr. Patel', '2026-03-07', 'Imaging', Icons.image, Colors.purple),
      _Report('Billing Statement', 'Accounts', '2026-03-06', 'Billing', Icons.receipt_long, Colors.green),
      _Report('Prescription Update', 'Dr. Sharma', '2026-03-05', 'Prescription', Icons.medication, Colors.teal),
    ];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            color: Colors.teal.shade50,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.teal.shade200),
          ),
          child: Column(
            children: [
              Icon(Icons.cloud_done_rounded, color: Colors.teal.shade400, size: 40),
              const SizedBox(height: 12),
              Text(t('reports.your_docs'), style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
              const SizedBox(height: 4),
              Text(t('reports.desc'), style: TextStyle(fontSize: 12, color: Colors.grey.shade600), textAlign: TextAlign.center),
            ],
          ),
        ),
        const SizedBox(height: 24),
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(t('reports.recent'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            Text('${reports.length} ${t('schedule.total')}', style: TextStyle(fontSize: 13, color: Colors.grey.shade500)),
          ],
        ),
        const SizedBox(height: 12),
        ...reports.map((r) => _reportCard(r, t)),
      ],
    );
  }

  Widget _reportCard(_Report r, String Function(String) t) {
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: ListTile(
        contentPadding: const EdgeInsets.all(14),
        leading: Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(color: r.color.withOpacity(0.1), borderRadius: BorderRadius.circular(12)),
          child: Icon(r.icon, color: r.color),
        ),
        title: Text(r.title, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
        subtitle: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const SizedBox(height: 2),
            Text('${t('reports.by')} ${r.uploadedBy}', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
            const SizedBox(height: 4),
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(color: r.color.withOpacity(0.1), borderRadius: BorderRadius.circular(6)),
                  child: Text(r.category, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: r.color)),
                ),
                const SizedBox(width: 8),
                Text(r.date, style: TextStyle(fontSize: 11, color: Colors.grey.shade400)),
              ],
            ),
          ],
        ),
        trailing: IconButton(icon: const Icon(Icons.download_rounded, color: Colors.teal), onPressed: () {}),
      ),
    );
  }
}

class _Report {
  final String title, uploadedBy, date, category;
  final IconData icon;
  final Color color;
  const _Report(this.title, this.uploadedBy, this.date, this.category, this.icon, this.color);
}
