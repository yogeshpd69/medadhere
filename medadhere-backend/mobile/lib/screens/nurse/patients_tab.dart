import 'package:flutter/material.dart';
import '../../main.dart';

class PatientsTab extends StatelessWidget {
  const PatientsTab({super.key});

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final patients = [
      _Patient('Ram Bahadur Thapa', 'P001', 'Ward 3, Bed 12', 3, 'Critical'),
      _Patient('Gita Sharma', 'P002', 'Ward 3, Bed 14', 1, 'Stable'),
      _Patient('Hari Krishna', 'P003', 'ICU, Bed 2', 5, 'Critical'),
      _Patient('Sita Devi', 'P004', 'Ward 1, Bed 5', 2, 'Stable'),
      _Patient('Bikram Singh', 'P005', 'Ward 2, Bed 8', 4, 'Stable'),
    ];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          children: [
            Expanded(child: _summaryCard(t('nurse.total'), '${patients.length}', Icons.people, Colors.indigo)),
            const SizedBox(width: 12),
            Expanded(child: _summaryCard(t('nurse.critical'), '${patients.where((p) => p.status == "Critical").length}', Icons.warning_amber_rounded, Colors.red)),
            const SizedBox(width: 12),
            Expanded(child: _summaryCard(t('nurse.pending'), '${patients.fold<int>(0, (sum, p) => sum + p.pendingDoses)}', Icons.pending_actions, Colors.orange)),
          ],
        ),
        const SizedBox(height: 20),
        Text(t('nurse.patient_list'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
        const SizedBox(height: 12),
        ...patients.map((p) => _patientCard(context, p, t)),
      ],
    );
  }

  Widget _summaryCard(String label, String value, IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: color.withOpacity(0.08),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: color.withOpacity(0.2)),
      ),
      child: Column(
        children: [
          Icon(icon, color: color, size: 24),
          const SizedBox(height: 8),
          Text(value, style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: color)),
          Text(label, style: TextStyle(fontSize: 11, color: color.withOpacity(0.7))),
        ],
      ),
    );
  }

  Widget _patientCard(BuildContext context, _Patient p, String Function(String) t) {
    final isCritical = p.status == 'Critical';
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () => _showPatientSchedule(context, p, t),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              CircleAvatar(
                radius: 24,
                backgroundColor: isCritical ? Colors.red.shade100 : Colors.indigo.shade100,
                child: Text(p.name[0], style: TextStyle(fontWeight: FontWeight.bold, color: isCritical ? Colors.red.shade800 : Colors.indigo.shade800)),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(child: Text(p.name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15))),
                        if (isCritical) Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                          decoration: BoxDecoration(color: Colors.red.shade50, borderRadius: BorderRadius.circular(8)),
                          child: Text(t('nurse.critical').toUpperCase(), style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.red.shade700)),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text('ID: ${p.id} • ${p.location}', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(color: Colors.orange.shade50, borderRadius: BorderRadius.circular(12)),
                child: Text('${p.pendingDoses}', style: TextStyle(fontWeight: FontWeight.bold, color: Colors.orange.shade800)),
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _showPatientSchedule(BuildContext context, _Patient p, String Function(String) t) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24))),
      builder: (ctx) => DraggableScrollableSheet(
        initialChildSize: 0.6,
        maxChildSize: 0.9,
        minChildSize: 0.4,
        expand: false,
        builder: (_, scrollCtrl) => ListView(
          controller: scrollCtrl,
          padding: const EdgeInsets.all(24),
          children: [
            Center(child: Container(width: 40, height: 4, decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2)))),
            const SizedBox(height: 20),
            Text(p.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
            Text('${p.id} • ${p.location}', style: TextStyle(color: Colors.grey.shade600)),
            const SizedBox(height: 24),
            Text(t('nurse.pending_doses'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: Colors.indigo)),
            const SizedBox(height: 12),
            ...List.generate(p.pendingDoses, (i) => Card(
              margin: const EdgeInsets.only(bottom: 8),
              child: ListTile(
                leading: Container(
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(color: Colors.orange.shade50, borderRadius: BorderRadius.circular(10)),
                  child: Icon(Icons.medication_rounded, color: Colors.orange.shade700),
                ),
                title: Text('${t('nurse.medication')} ${i + 1}', style: const TextStyle(fontWeight: FontWeight.w600)),
                subtitle: Text(t('nurse.dose_due')),
                trailing: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.green, foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  ),
                  onPressed: () {
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('${t('nurse.dose_logged')} ${p.name}'), backgroundColor: Colors.green));
                  },
                  child: Text(t('nurse.log'), style: const TextStyle(fontSize: 13)),
                ),
              ),
            )),
          ],
        ),
      ),
    );
  }
}

class _Patient {
  final String name, id, location, status;
  final int pendingDoses;
  const _Patient(this.name, this.id, this.location, this.pendingDoses, this.status);
}
