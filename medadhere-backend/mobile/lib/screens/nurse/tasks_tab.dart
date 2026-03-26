import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../../locale/app_locale.dart';
import '../../api_config.dart';
import '../../services/auth_service.dart';
import '../shared/patient_cardex_screen.dart';

class TasksTab extends StatefulWidget {
  const TasksTab({super.key});

  @override
  State<TasksTab> createState() => _TasksTabState();
}

class _TasksTabState extends State<TasksTab> {
  List<Map<String, dynamic>> _tasks = [];
  bool _loading = true;
  int _completedCount = 0;

  @override
  void initState() {
    super.initState();
    _fetchTasks();
  }

  Future<void> _fetchTasks() async {
    final token = await AuthService.getToken();
    if (token == null) return;

    try {
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}/nurse/pending'),
        headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final List<Map<String, dynamic>> tasks = [];
        int completed = 0;

        for (final schedule in (data['pending'] ?? [])) {
          for (final dose in (schedule['doses'] ?? [])) {
            tasks.add({
              'scheduleId': schedule['scheduleId'],
              'patientId': schedule['patientId'],
              'patientName': schedule['patientName'],
              'doseId': dose['doseId'],
              'medicineName': dose['medicineName'] ?? 'Unknown',
              'dosage': dose['dosage'] ?? '',
              'scheduledAt': dose['scheduledAt'] ?? '',
              'status': dose['status'] ?? 'pending',
            });
            if (dose['status'] == 'taken' || dose['status'] == 'delayed') {
              completed++;
            }
          }
        }

        // Sort tasks by scheduled time (e.g. 08:00 AM before 10:00 AM)
        tasks.sort((a, b) {
          final timeA = a['scheduledAt'] ?? '';
          final timeB = b['scheduledAt'] ?? '';
          return timeA.compareTo(timeB);
        });

        if (mounted) {
          setState(() {
            _tasks = tasks;
            _completedCount = completed;
            _loading = false;
          });
        }
      }
    } catch (e) {
      print('Error fetching tasks: $e');
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _logDose(Map<String, dynamic> task, String status,
      {String? note, String? temperature, String? heartRate, String? bloodPressure}) async {
    final token = await AuthService.getToken();
    if (token == null) return;

    try {
      final response = await http.post(
        Uri.parse('${ApiConfig.baseUrl}/nurse/doses/log'),
        headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
        body: jsonEncode({
          'scheduleId': task['scheduleId'],
          'doseId': task['doseId'],
          'patientId': task['patientId'],
          'status': status,
          'note': note,
          'temperature': temperature,
          'heartRate': heartRate,
          'bloodPressure': bloodPressure,
        }),
      );

      if (response.statusCode == 201) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text('${task['medicineName']} logged as $status'), backgroundColor: Colors.green),
          );
          _fetchTasks(); // Refresh
        }
      } else {
        final data = jsonDecode(response.body);
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(data['message'] ?? 'Failed to log dose'), backgroundColor: Colors.red),
          );
        }
      }
    } catch (e) {
      print('Error logging dose: $e');
    }
  }

  void _showVitalsSheet(Map<String, dynamic> task) {
    final tempCtrl = TextEditingController();
    final hrCtrl = TextEditingController();
    final bpCtrl = TextEditingController();
    final noteCtrl = TextEditingController();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (ctx) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(ctx).viewInsets.bottom, left: 20, right: 20, top: 20),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(child: Container(width: 40, height: 4, decoration: BoxDecoration(color: Colors.grey.shade300, borderRadius: BorderRadius.circular(2)))),
              const SizedBox(height: 16),
              Text('Log Dose - ${task['medicineName']}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              Text('Patient: ${task['patientName']}', style: TextStyle(color: Colors.grey.shade600)),
              const SizedBox(height: 20),

              // Vitals Section (Cardex Back)
              const Text('Patient Vitals (optional)', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 14)),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(child: TextField(controller: tempCtrl, decoration: const InputDecoration(labelText: 'Temp (F)', prefixIcon: Icon(Icons.thermostat, size: 18)), keyboardType: TextInputType.number)),
                  const SizedBox(width: 10),
                  Expanded(child: TextField(controller: hrCtrl, decoration: const InputDecoration(labelText: 'Heart Rate', prefixIcon: Icon(Icons.monitor_heart, size: 18)), keyboardType: TextInputType.number)),
                ],
              ),
              const SizedBox(height: 10),
              TextField(controller: bpCtrl, decoration: const InputDecoration(labelText: 'Blood Pressure (e.g. 120/80)', prefixIcon: Icon(Icons.bloodtype, size: 18))),
              const SizedBox(height: 10),
              TextField(controller: noteCtrl, decoration: const InputDecoration(labelText: 'Note (optional)'), maxLines: 2),
              const SizedBox(height: 20),

              Row(
                children: [
                  Expanded(
                    child: ElevatedButton.icon(
                      icon: const Icon(Icons.check_circle),
                      label: const Text('Taken'),
                      style: ElevatedButton.styleFrom(backgroundColor: Colors.green, foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 14)),
                      onPressed: () {
                        Navigator.pop(ctx);
                        _logDose(task, 'taken', note: noteCtrl.text, temperature: tempCtrl.text, heartRate: hrCtrl.text, bloodPressure: bpCtrl.text);
                      },
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: ElevatedButton.icon(
                      icon: const Icon(Icons.access_time),
                      label: const Text('Delayed'),
                      style: ElevatedButton.styleFrom(backgroundColor: Colors.orange, foregroundColor: Colors.white, padding: const EdgeInsets.symmetric(vertical: 14)),
                      onPressed: () {
                        Navigator.pop(ctx);
                        _logDose(task, 'delayed', note: noteCtrl.text, temperature: tempCtrl.text, heartRate: hrCtrl.text, bloodPressure: bpCtrl.text);
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  icon: const Icon(Icons.cancel_outlined, color: Colors.red),
                  label: const Text('Missed / Skipped', style: TextStyle(color: Colors.red)),
                  style: OutlinedButton.styleFrom(side: const BorderSide(color: Colors.red), padding: const EdgeInsets.symmetric(vertical: 14)),
                  onPressed: () {
                    Navigator.pop(ctx);
                    _logDose(task, 'missed', note: noteCtrl.text);
                  },
                ),
              ),
              const SizedBox(height: 20),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final total = _tasks.length;
    final progress = total > 0 ? _completedCount / total : 0.0;

    return _loading
        ? const Center(child: CircularProgressIndicator())
        : ListView(
            padding: const EdgeInsets.all(16),
            children: [
              // Progress Card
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
                          Text('$_completedCount / $total ${t('tasks.completed')}', style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.bold)),
                          const SizedBox(height: 12),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child: LinearProgressIndicator(
                              value: progress,
                              minHeight: 8,
                              backgroundColor: Colors.white24,
                              valueColor: const AlwaysStoppedAnimation<Color>(Colors.greenAccent),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 20),
                    Container(
                      padding: const EdgeInsets.all(14),
                      decoration: BoxDecoration(color: Colors.white.withOpacity(0.2), borderRadius: BorderRadius.circular(16)),
                      child: Text('${(progress * 100).toStringAsFixed(0)}%', style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 24),

              if (_tasks.isEmpty)
                Center(child: Text(t('tasks.no_tasks') == 'tasks.no_tasks' ? 'No pending tasks for today.' : t('tasks.no_tasks'), style: TextStyle(color: Colors.grey.shade500, fontSize: 14))),

              ..._tasks.map((tk) => _taskCard(context, tk, t)),
            ],
          );
  }

  Widget _taskCard(BuildContext context, Map<String, dynamic> tk, String Function(String) t) {
    final status = tk['status'] ?? 'pending';
    Color statusColor;
    IconData statusIcon;
    String statusLabel;

    switch (status) {
      case 'taken':
        statusColor = Colors.green;
        statusIcon = Icons.check_circle;
        statusLabel = t('schedule.taken');
        break;
      case 'delayed':
        statusColor = Colors.orange;
        statusIcon = Icons.access_time;
        statusLabel = t('nurse.pending');
        break;
      default:
        statusColor = Colors.blue;
        statusIcon = Icons.schedule;
        statusLabel = t('tasks.upcoming');
    }

    final time = tk['scheduledAt']?.toString().split('T').last.substring(0, 5) ?? '--:--';

    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(14),
        side: BorderSide(color: statusColor.withOpacity(0.3)),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: () {
          // Navigate to patient cardex when clicking the task
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (context) => PatientCardexScreen(
                patientId: tk['patientId'],
                patientName: tk['patientName'] ?? 'Patient',
                location: 'Ward', // Fallback location
              ),
            ),
          );
        },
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
                  Text('${tk['medicineName']} ${tk['dosage']}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                  const SizedBox(height: 2),
                  Text(tk['patientName'] ?? '', style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Icon(Icons.schedule, size: 13, color: Colors.grey.shade500),
                      const SizedBox(width: 4),
                      Text(time, style: TextStyle(fontSize: 12, color: Colors.grey.shade500)),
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
            if (status == 'pending')
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.green,
                  foregroundColor: Colors.white,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                ),
                onPressed: () => _showVitalsSheet(tk),
                child: Text(t('nurse.log'), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold)),
              ),
          ],
        ),
        ),
      ),
    );
  }
}
