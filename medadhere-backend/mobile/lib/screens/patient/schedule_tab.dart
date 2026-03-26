import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../../locale/app_locale.dart';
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
      final schedRes = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/patient/medications'),
        headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
      );

      if (schedRes.statusCode == 200) {
        final data = jsonDecode(schedRes.body);
        final schedules = data['medications'] ?? [];
        
        final String todayStr = DateTime.now().toIso8601String().split('T').first;
        final List<Map<String, dynamic>> groupedMeds = [];
        int takenOverall = 0;
        int totalOverall = 0;

        for (final sched in schedules) {
          final createdAt = DateTime.parse(sched['createdAt']);
          final allDoses = sched['doses'] ?? [];

          // Group by medicine name for the UI
          final Map<String, Map<String, dynamic>> todayMedsMap = {};

          for (final dose in allDoses) {
            final doseDate = dose['scheduledAt']?.toString().split('T').first;
            
            // Calculate overall adherence stats from all doses
            totalOverall++;
            if (dose['status'] == 'taken') takenOverall++;

            // Only process today's doses for the dashboard list
            if (doseDate == todayStr) {
              final name = dose['medicineName'] ?? 'Unknown';
              if (!todayMedsMap.containsKey(name)) {
                todayMedsMap[name] = {
                  'name': name,
                  'dose': dose['dosage'] ?? '',
                  'instructions': dose['instructions'] ?? '',
                  'totalToday': 0,
                  'takenToday': 0,
                  'times': [],
                  'durationDays': 0, // We need to estimate or get this
                  'daysRemaining': 0,
                };
              }

              todayMedsMap[name]!['totalToday']++;
              if (dose['status'] == 'taken') todayMedsMap[name]!['takenToday']++;
              
              final time = dose['scheduledAt']?.toString().split('T').last.substring(0, 5) ?? '--:--';
              todayMedsMap[name]!['times'].add({'time': time, 'status': dose['status']});
            }
          }

          todayMedsMap.forEach((key, value) {
            // Calculate remaining days if we have doses beyond today
            final lastDoseDate = allDoses.isEmpty ? DateTime.now() : DateTime.parse(allDoses.last['scheduledAt']);
            final diff = lastDoseDate.difference(DateTime.now()).inDays + 1;
            value['daysRemaining'] = diff > 0 ? diff : 0;
            
            groupedMeds.add(value);
          });
        }

        if (mounted) {
          setState(() {
            _meds = groupedMeds;
            _totalDoses = totalOverall;
            _takenDoses = takenOverall;
            _adherenceRate = totalOverall > 0 ? (takenOverall / totalOverall) * 100 : 0;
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

        ..._meds.map((m) => _medCard(m, t)),
      ],
    );
  }

  Widget _medCard(Map<String, dynamic> m, String Function(String) t) {
    final name = m['name'];
    final dose = m['dose'];
    final instr = m['instructions'];
    final taken = m['takenToday'];
    final total = m['totalToday'];
    final allTaken = taken == total && total > 0;
    final daysLeft = m['daysRemaining'];

    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(16),
        side: BorderSide(color: allTaken ? Colors.teal.shade200 : Colors.orange.shade200, width: 1.5),
      ),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: allTaken ? Colors.teal.shade50 : Colors.orange.shade50,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Icon(
                allTaken ? Icons.verified_rounded : Icons.pending_actions_rounded,
                color: allTaken ? Colors.teal : Colors.orange,
                size: 28,
              ),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 17)),
                      if (daysLeft > 0)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(color: Colors.blue.shade50, borderRadius: BorderRadius.circular(4)),
                          child: Text('$daysLeft days left', style: TextStyle(fontSize: 10, color: Colors.blue.shade700, fontWeight: FontWeight.bold)),
                        ),
                    ],
                  ),
                  const SizedBox(height: 2),
                  Text('$dose - $instr', style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      Icon(Icons.checklist_rtl_rounded, size: 14, color: Colors.grey.shade500),
                      const SizedBox(width: 4),
                      Text('$taken / $total ${t('schedule.taken').toLowerCase()}', style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.teal)),
                      const SizedBox(width: 12),
                      Expanded(
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(2),
                          child: LinearProgressIndicator(
                            value: total > 0 ? taken / total : 0,
                            backgroundColor: Colors.grey.shade100,
                            minHeight: 4,
                            valueColor: AlwaysStoppedAnimation<Color>(allTaken ? Colors.teal : Colors.orange),
                          ),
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
