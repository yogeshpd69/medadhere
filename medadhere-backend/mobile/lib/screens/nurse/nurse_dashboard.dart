import 'package:flutter/material.dart';
import '../../locale/app_locale.dart';
import '../chat_history_screen.dart';
import 'patients_tab.dart';
import 'tasks_tab.dart';
import 'notifications_tab.dart';
import 'nurse_profile_tab.dart';

class NurseDashboard extends StatefulWidget {
  const NurseDashboard({super.key});

  @override
  State<NurseDashboard> createState() => _NurseDashboardState();
}

class _NurseDashboardState extends State<NurseDashboard> {
  int _currentIndex = 0;

  final _pages = const [
    PatientsTab(),
    TasksTab(),
    StaffNotificationsTab(),
    StaffProfileTab(),
  ];

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final titles = [t('nurse.patients'), t('nurse.tasks'), t('nurse.notifications'), t('nurse.profile')];

    return Scaffold(
      appBar: AppBar(
        title: Text(titles[_currentIndex], style: const TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.indigo,
        foregroundColor: Colors.white,
        automaticallyImplyLeading: false,
        actions: [
          if (_currentIndex == 0)
            IconButton(icon: const Icon(Icons.search_rounded), onPressed: () {}),
        ],
      ),
      body: AnimatedSwitcher(
        duration: const Duration(milliseconds: 300),
        child: _pages[_currentIndex],
      ),
      floatingActionButton: FloatingActionButton(
        heroTag: 'nurse_chatbot',
        backgroundColor: Colors.indigo,
        onPressed: () {
          Navigator.push(context, MaterialPageRoute(builder: (_) => const ChatHistoryScreen(role: 'nurse')));
        },
        child: const Icon(Icons.psychology_rounded, color: Colors.white),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (i) => setState(() => _currentIndex = i),
        indicatorColor: Colors.indigo.shade100,
        destinations: [
          NavigationDestination(icon: const Icon(Icons.people_outline), selectedIcon: const Icon(Icons.people, color: Colors.indigo), label: t('nurse.tab.patients')),
          NavigationDestination(icon: const Icon(Icons.pending_actions_outlined), selectedIcon: const Icon(Icons.pending_actions, color: Colors.indigo), label: t('nurse.tab.tasks')),
          NavigationDestination(icon: const Icon(Icons.notifications_outlined), selectedIcon: const Icon(Icons.notifications, color: Colors.indigo), label: t('nurse.tab.alerts')),
          NavigationDestination(icon: const Icon(Icons.person_outline), selectedIcon: const Icon(Icons.person, color: Colors.indigo), label: t('nurse.tab.profile')),
        ],
      ),
    );
  }
}
