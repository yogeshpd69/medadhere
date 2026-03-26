import 'package:flutter/material.dart';
import '../../locale/app_locale.dart';
import '../chat_history_screen.dart';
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
      body: Column(
        children: [
          // Quick Actions Header
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: Colors.teal.shade50,
              border: Border(bottom: BorderSide(color: Colors.teal.shade100)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: _quickActionBtn(
                    label: t('chatbot.ai_assistant'),
                    icon: Icons.auto_awesome,
                    color: Colors.teal,
                    onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ChatHistoryScreen(role: 'patient'))),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _quickActionBtn(
                    label: t('emergency.sos'),
                    icon: Icons.emergency_rounded,
                    color: Colors.red,
                    onTap: _sendingSos ? null : _handleEmergency,
                    isLoading: _sendingSos,
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 300),
              child: _pages[_currentIndex],
            ),
          ),
        ],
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

  Widget _quickActionBtn({required String label, required IconData icon, required Color color, required VoidCallback? onTap, bool isLoading = false}) {
    return Material(
      color: Colors.white,
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 8),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: color.withOpacity(0.3)),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (isLoading)
                const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.red))
              else
                Icon(icon, color: color, size: 18),
              const SizedBox(width: 6),
              Text(label, style: TextStyle(color: color, fontWeight: FontWeight.bold, fontSize: 13)),
            ],
          ),
        ),
      ),
    );
  }
}
