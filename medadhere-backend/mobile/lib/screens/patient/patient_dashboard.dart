import 'package:flutter/material.dart';
import '../../main.dart';
import '../chatbot_screen.dart';
import 'schedule_tab.dart';
import 'reports_tab.dart';
import 'notifications_tab.dart';
import 'patient_profile_tab.dart';
import '../../services/patient_service.dart';

class PatientDashboard extends StatefulWidget {
  const PatientDashboard({super.key});

  @override
  State<PatientDashboard> createState() => _PatientDashboardState();
}

class _PatientDashboardState extends State<PatientDashboard> {
  int _currentIndex = 0;
  bool _sendingSos = false;

  final _pages = const [
    ScheduleTab(),
    ReportsTab(),
    PatientNotificationsTab(),
    PatientProfileTab(),
  ];

  Future<void> _handleEmergency() async {
    final t = LocaleProvider.of(context).t;
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(t('emergency.confirm_title'), style: const TextStyle(color: Colors.red, fontWeight: FontWeight.bold)),
        content: Text(t('emergency.confirm_desc')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: Text(t('landing.continue').replaceAll('Continue', 'Cancel'))), // Using 'continue' as fallback or just 'Cancel'
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red, foregroundColor: Colors.white),
            onPressed: () => Navigator.pop(ctx, true), 
            child: Text(t('emergency.sos'))
          ),
        ],
      ),
    );

    if (confirm == true) {
      setState(() => _sendingSos = true);
      final res = await PatientService.triggerEmergency();
      if (!mounted) return;
      setState(() => _sendingSos = false);

      if (res['success']) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(t('emergency.sent')), backgroundColor: Colors.red)
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(res['message'] ?? 'Error'), backgroundColor: Colors.grey.shade800)
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final titles = [t('patient.schedule'), t('patient.reports'), t('patient.notifications'), t('patient.profile')];

    return Scaffold(
      appBar: AppBar(
        title: Text(titles[_currentIndex], style: const TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.teal,
        foregroundColor: Colors.white,
        automaticallyImplyLeading: false,
        actions: [
          IconButton(
            onPressed: _sendingSos ? null : _handleEmergency,
            icon: Icon(_sendingSos ? Icons.sync : Icons.emergency_share, color: Colors.red.shade100),
            tooltip: t('emergency.sos'),
          )
        ],
      ),
      body: AnimatedSwitcher(
        duration: const Duration(milliseconds: 300),
        child: _pages[_currentIndex],
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerDocked,
      floatingActionButton: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 10),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            FloatingActionButton(
              heroTag: 'sos_btn',
              backgroundColor: Colors.red,
              onPressed: _sendingSos ? null : _handleEmergency,
              child: _sendingSos 
                ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                : const Icon(Icons.emergency_rounded, color: Colors.white),
            ),
            FloatingActionButton.extended(
              heroTag: 'patient_chatbot',
              backgroundColor: Colors.teal,
              onPressed: () {
                Navigator.push(context, MaterialPageRoute(builder: (_) => const ChatbotScreen(role: 'patient')));
              },
              icon: const Icon(Icons.chat_bubble_outline, color: Colors.white),
              label: Text(t('chatbot.ai_assistant'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
            ),
          ],
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (i) => setState(() => _currentIndex = i),
        indicatorColor: Colors.teal.shade100,
        destinations: [
          NavigationDestination(icon: const Icon(Icons.medication_outlined), selectedIcon: const Icon(Icons.medication, color: Colors.teal), label: t('patient.tab.schedule')),
          NavigationDestination(icon: const Icon(Icons.insert_chart_outlined), selectedIcon: const Icon(Icons.insert_chart, color: Colors.teal), label: t('patient.tab.reports')),
          NavigationDestination(icon: const Icon(Icons.notifications_outlined), selectedIcon: const Icon(Icons.notifications, color: Colors.teal), label: t('patient.tab.alerts')),
          NavigationDestination(icon: const Icon(Icons.person_outline), selectedIcon: const Icon(Icons.person, color: Colors.teal), label: t('patient.tab.profile')),
        ],
      ),
    );
  }
}
