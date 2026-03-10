import 'package:flutter/material.dart';
import '../../main.dart';

class ScheduleTab extends StatelessWidget {
  const ScheduleTab({super.key});

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Adherence Score Hero Card
        Container(
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: [Colors.teal.shade400, Colors.teal.shade700]),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t('schedule.adherence'), style: TextStyle(color: Colors.white.withOpacity(0.8), fontSize: 13)),
                    const SizedBox(height: 8),
                    const Text('94%', style: TextStyle(color: Colors.white, fontSize: 40, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 4),
                    Text(t('schedule.great_job'), style: const TextStyle(color: Colors.white, fontSize: 14)),
                  ],
                ),
              ),
              SizedBox(
                width: 80,
                height: 80,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    SizedBox(
                      width: 80, height: 80,
                      child: CircularProgressIndicator(
                        value: 0.94,
                        strokeWidth: 8,
                        backgroundColor: Colors.white24,
                        valueColor: const AlwaysStoppedAnimation<Color>(Colors.greenAccent),
                      ),
                    ),
                    const Icon(Icons.trending_up, color: Colors.white, size: 28),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),

        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(t('schedule.today_meds'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            Text('3 ${t('schedule.total')}', style: TextStyle(fontSize: 13, color: Colors.grey.shade500)),
          ],
        ),
        const SizedBox(height: 16),

        _medCard('Metformin', '500mg', '08:00 AM', t('schedule.after_breakfast'), true, t),
        _medCard('Amlodipine', '5mg', '08:00 AM', t('schedule.with_water'), true, t),
        _medCard('Insulin', '10 units', '08:00 PM', t('schedule.before_dinner'), false, t),

        const SizedBox(height: 24),

        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: Colors.grey.shade50,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: Colors.grey.shade200),
          ),
          child: Row(
            children: [
              Icon(Icons.calendar_today, color: Colors.grey.shade400),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(t('schedule.tomorrow'), style: TextStyle(fontWeight: FontWeight.w600, color: Colors.grey.shade700)),
                    Text('3 ${t('schedule.meds_scheduled')}', style: TextStyle(fontSize: 12, color: Colors.grey.shade500)),
                  ],
                ),
              ),
              Icon(Icons.chevron_right, color: Colors.grey.shade400),
            ],
          ),
        ),
      ],
    );
  }

  Widget _medCard(String name, String dose, String time, String instruction, bool taken, String Function(String) t) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: taken ? Colors.green.shade200 : Colors.orange.shade200),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: taken ? Colors.green.shade50 : Colors.orange.shade50,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Icon(
                taken ? Icons.check_circle_rounded : Icons.access_time_filled_rounded,
                color: taken ? Colors.green : Colors.orange,
                size: 28,
              ),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                  const SizedBox(height: 2),
                  Text('$dose • $instruction', style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      Icon(Icons.schedule, size: 14, color: Colors.grey.shade500),
                      const SizedBox(width: 4),
                      Text(time, style: const TextStyle(fontWeight: FontWeight.w500, color: Colors.teal)),
                      const SizedBox(width: 12),
                      Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: taken ? Colors.green.shade50 : Colors.orange.shade50,
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Text(
                          taken ? t('schedule.taken') : t('schedule.pending'),
                          style: TextStyle(fontSize: 11, fontWeight: FontWeight.bold, color: taken ? Colors.green : Colors.orange),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
