import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../../main.dart';
import '../../api_config.dart';
import '../../services/auth_service.dart';

class ScheduleTab extends StatefulWidget {
  const ScheduleTab({super.key});

  @override
  State<ScheduleTab> createState() => _ScheduleTabState();
}

class _ScheduleTabState extends State<ScheduleTab> {
  bool _loading = true;
  double _adherenceRate = 0;
  int _totalDoses = 0;
  int _takenDoses = 0;
  List<Map<String, dynamic>> _meds = [];

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  Future<void> _fetchData() async {
    final token = await AuthService.getToken();
    if (token == null) return;

    try {
      // Fetch patient's own schedule
      final schedRes = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/patient/schedules'),
        headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
      );

      if (schedRes.statusCode == 200) {
        final data = jsonDecode(schedRes.body);
        final schedules = data['schedules'] ?? [];
        final List<Map<String, dynamic>> meds = [];
        int taken = 0;
        int total = 0;

        for (final sched in schedules) {
          for (final dose in (sched['doses'] ?? [])) {
            total++;
            final isTaken = dose['status'] == 'taken';
            if (isTaken) taken++;
            meds.add({
              'name': dose['medicineName'] ?? 'Unknown',
              'dose': dose['dosage'] ?? '',
              'time': dose['scheduledAt']?.toString().split('T').last.substring(0, 5) ?? '--:--',
              'instructions': dose['instructions'] ?? '',
              'taken': isTaken,
            });
          }
        }

        if (mounted) {
          setState(() {
            _meds = meds;
            _totalDoses = total;
            _takenDoses = taken;
            _adherenceRate = total > 0 ? (taken / total) * 100 : 0;
            _loading = false;
          });
        }
      }
    } catch (e) {
      print('Error fetching schedule: $e');
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;

    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }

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
                    Text('${_adherenceRate.toStringAsFixed(0)}%', style: const TextStyle(color: Colors.white, fontSize: 40, fontWeight: FontWeight.bold)),
                    const SizedBox(height: 4),
                    Text(
                      _adherenceRate >= 90 ? t('schedule.great_job') : (_adherenceRate >= 70 ? 'Keep it up!' : 'Needs improvement'),
                      style: const TextStyle(color: Colors.white, fontSize: 14),
                    ),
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
                        value: _adherenceRate / 100,
                        strokeWidth: 8,
                        backgroundColor: Colors.white24,
                        valueColor: const AlwaysStoppedAnimation<Color>(Colors.greenAccent),
                      ),
                    ),
                    Icon(_adherenceRate >= 70 ? Icons.trending_up : Icons.trending_down, color: Colors.white, size: 28),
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
            Text('$_totalDoses ${t('schedule.total')}', style: TextStyle(fontSize: 13, color: Colors.grey.shade500)),
          ],
        ),
        const SizedBox(height: 16),

        if (_meds.isEmpty)
          Center(child: Text('No medications scheduled.', style: TextStyle(color: Colors.grey.shade500))),

        ..._meds.map((m) => _medCard(m['name'], m['dose'], m['time'], m['instructions'], m['taken'], t)),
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
                  Text('$dose ${instruction.isNotEmpty ? "- $instruction" : ""}', style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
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
