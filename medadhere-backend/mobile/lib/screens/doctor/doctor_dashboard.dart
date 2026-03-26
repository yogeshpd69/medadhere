import 'package:flutter/material.dart';
import '../../locale/app_locale.dart';
import '../nurse/patients_tab.dart'; // Reuse patients tab for now as requested
import '../nurse/notifications_tab.dart';
import './doctor_profile_tab.dart';
import '../chat_history_screen.dart';

class DoctorDashboard extends StatefulWidget {
  const DoctorDashboard({super.key});

  @override
  State<DoctorDashboard> createState() => _DoctorDashboardState();
}

class _DoctorDashboardState extends State<DoctorDashboard> {
  int _currentIndex = 0;

  final _pages = const [
    PatientsTab(), // Doctors also see patients first
    StaffNotificationsTab(),
    DoctorProfileTab(), // Dedicated profile for doctors
  ];

  @override
  Widget build(BuildContext context) {
    final t = LocaleProvider.of(context).t;
    final titles = [t('nurse.patients'), t('nurse.notifications'), t('nurse.profile')];

    return Scaffold(
      appBar: AppBar(
        title: Text(titles[_currentIndex], style: const TextStyle(fontWeight: FontWeight.bold)),
        backgroundColor: Colors.deepOrange,
        foregroundColor: Colors.white,
        automaticallyImplyLeading: false,
      ),
      body: AnimatedSwitcher(
        duration: const Duration(milliseconds: 300),
        child: _pages[_currentIndex],
      ),
      floatingActionButton: FloatingActionButton(
        heroTag: 'doctor_chatbot',
        backgroundColor: Colors.deepOrange,
        onPressed: () {
          Navigator.push(context, MaterialPageRoute(builder: (_) => const ChatHistoryScreen(role: 'doctor')));
        },
        child: const Icon(Icons.psychology_rounded, color: Colors.white),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _currentIndex,
        onDestinationSelected: (i) => setState(() => _currentIndex = i),
        indicatorColor: Colors.deepOrange.shade100,
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.people_outline), 
            selectedIcon: const Icon(Icons.people, color: Colors.deepOrange), 
            label: t('nurse.tab.patients')
          ),
          NavigationDestination(
            icon: const Icon(Icons.notifications_outlined), 
            selectedIcon: const Icon(Icons.notifications, color: Colors.deepOrange), 
            label: t('nurse.tab.alerts')
          ),
          NavigationDestination(
            icon: const Icon(Icons.person_outline), 
            selectedIcon: const Icon(Icons.person, color: Colors.deepOrange), 
            label: t('nurse.tab.profile')
          ),
        ],
      ),
    );
  }
}
