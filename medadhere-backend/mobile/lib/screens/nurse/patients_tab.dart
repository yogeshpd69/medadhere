import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../../locale/app_locale.dart';
import '../../api_config.dart';
import '../../services/auth_service.dart';
import '../../services/cache_service.dart';
import '../shared/patient_cardex_screen.dart';

class PatientsTab extends StatefulWidget {
  const PatientsTab({super.key});

  @override
  State<PatientsTab> createState() => _PatientsTabState();
}

class _PatientsTabState extends State<PatientsTab> {
  bool _loading = true;
  String _role = 'nurse';
  List<Map<String, dynamic>> _patients = [];

  Color get primaryColor => _role == 'doctor' ? Colors.deepOrange : Colors.indigo;

  @override
  void initState() {
    super.initState();
    _fetchPatients();
  }

  Future<void> _fetchPatients() async {
    final token = await AuthService.getToken();
    if (token == null) return;

    final role = await AuthService.getRole();
    final cacheKey = 'patients_$role';

    // 1. Try to load from cache first
    final cachedData = await CacheService.get(cacheKey);
    if (cachedData != null && mounted) {
      final List<Map<String, dynamic>> cachedPatients = [];
      for (final p in (cachedData['patients'] ?? [])) {
        cachedPatients.add({
          'name': p['fullName'] ?? 'Unknown',
          'id': p['patientId'] ?? p['id'] ?? '',
          'uid': p['id'] ?? '',
          'location': p['location'] ?? p['ward'] ?? 'Ward —',
          'status': (p['diagnosedDiseases'] != null && (p['diagnosedDiseases'] as List).isNotEmpty) ? 'Has Diagnosis' : 'Stable',
          'bloodGroup': p['bloodGroup'] ?? '',
          'gender': p['gender'] ?? '',
        });
      }
      setState(() { _patients = cachedPatients; _loading = false; });
    }

    try {
      final endpoint = role == 'doctor' ? '/doctor/patients' : '/nurse/patients';
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}$endpoint'),
        headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
      );
      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        
        // Update cache
        await CacheService.cache(cacheKey, data, ttl: const Duration(minutes: 10));

        final List<Map<String, dynamic>> patients = [];
        for (final p in (data['patients'] ?? [])) {
          patients.add({
            'name': p['fullName'] ?? 'Unknown',
            'id': p['patientId'] ?? p['id'] ?? '',
            'uid': p['id'] ?? '',
            'location': p['location'] ?? p['ward'] ?? 'Ward —',
            'status': (p['diagnosedDiseases'] != null && (p['diagnosedDiseases'] as List).isNotEmpty) ? 'Has Diagnosis' : 'Stable',
            'bloodGroup': p['bloodGroup'] ?? '',
            'gender': p['gender'] ?? '',
          });
        }
        if (mounted) setState(() { _patients = patients; _loading = false; });
      } else {
        if (mounted) setState(() => _loading = false);
      }
    } catch (e) {
      print('Error fetching patients: $e');
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;

    if (_loading) return const Center(child: CircularProgressIndicator());

    return RefreshIndicator(
      onRefresh: _fetchPatients,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Row(
            children: [
              Expanded(child: _summaryCard(t('nurse.total'), '${_patients.length}', Icons.people, primaryColor)),
              const SizedBox(width: 12),
              Expanded(child: _summaryCard(t('nurse.critical'), '0', Icons.warning_amber_rounded, Colors.red)),
              const SizedBox(width: 12),
              Expanded(child: _summaryCard(t('nurse.pending'), '—', Icons.pending_actions, Colors.orange)),
            ],
          ),
          const SizedBox(height: 20),
          Text(t('nurse.patient_list'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          const SizedBox(height: 12),
          if (_patients.isEmpty)
            Center(
              child: Padding(
                padding: const EdgeInsets.all(32),
                child: Text('No patients assigned yet.', style: TextStyle(color: Colors.grey.shade500)),
              ),
            )
          else
            ..._patients.map((p) => _patientCard(context, p, t)),
        ],
      ),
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

  Widget _patientCard(BuildContext context, Map<String, dynamic> p, String Function(String) t) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: () {
          Navigator.push(
            context,
            MaterialPageRoute(
              builder: (context) => PatientCardexScreen(
                patientId: p['uid'].isNotEmpty ? p['uid'] : p['id'],
                patientDisplayId: p['id'], // Human-readable ID (e.g. PAT-001)
                patientName: p['name'],
                location: p['location'],
              ),
            ),
          );
        },
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Row(
            children: [
              CircleAvatar(
                radius: 24,
                backgroundColor: primaryColor.withOpacity(0.1),
                child: Text(p['name'][0], style: TextStyle(fontWeight: FontWeight.bold, color: primaryColor)),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(p['name'], style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15)),
                    const SizedBox(height: 4),
                    Text('ID: ${p['id']} • ${p['location']}', style: TextStyle(fontSize: 12, color: Colors.grey.shade600)),
                    if (p['bloodGroup'].isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 2),
                        child: Text('Blood: ${p['bloodGroup']}', style: TextStyle(fontSize: 11, color: Colors.grey.shade500)),
                      ),
                  ],
                ),
              ),
              const Icon(Icons.chevron_right, color: Colors.grey),
            ],
          ),
        ),
      ),
    );
  }
}
