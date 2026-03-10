import 'package:flutter/material.dart';
import '../../main.dart';
import '../chatbot_screen.dart';
import 'schedule_tab.dart';
import 'reports_tab.dart';
import 'notifications_tab.dart';
import 'patient_profile_tab.dart';

class PatientDashboard extends StatefulWidget {
  const PatientDashboard({super.key});

  @override
  State<PatientDashboard> createState() => _PatientDashboardState();
}

class _PatientDashboardState extends State<PatientDashboard> {
  int _currentIndex = 0;

  final _pages = const [
    ScheduleTab(),
    ReportsTab(),
    PatientNotificationsTab(),
    PatientProfileTab(),
  ];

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
      ),
      body: AnimatedSwitcher(
        duration: const Duration(milliseconds: 300),
        child: _pages[_currentIndex],
      ),
      floatingActionButton: FloatingActionButton.extended(
        heroTag: 'patient_chatbot',
        backgroundColor: Colors.teal,
        onPressed: () {
          Navigator.push(context, MaterialPageRoute(builder: (_) => const ChatbotScreen(role: 'patient')));
        },
        icon: const Icon(Icons.chat_bubble_outline, color: Colors.white),
        label: Text(t('chatbot.ai_assistant'), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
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
