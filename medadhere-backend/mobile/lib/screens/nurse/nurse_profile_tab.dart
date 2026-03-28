import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import '../../locale/app_locale.dart';
import '../../api_config.dart';
import '../../services/auth_service.dart';
import '../../services/cache_service.dart';
import '../landing_screen.dart';

class StaffProfileTab extends StatefulWidget {
  const StaffProfileTab({super.key});

  @override
  State<StaffProfileTab> createState() => _StaffProfileTabState();
}

class _StaffProfileTabState extends State<StaffProfileTab> {
  bool _loading = true;
  String _role = 'nurse';
  Map<String, dynamic>? _profile;

  @override
  void initState() {
    super.initState();
    _fetchProfile();
  }

  Future<void> _fetchProfile() async {
    final token = await AuthService.getToken();
    final role = await AuthService.getRole() ?? 'nurse';
    if (token == null) return;

    final cacheKey = 'profile_$role';
    
    // 1. Try to load from cache first for instant UI
    final cachedData = await CacheService.get(cacheKey);
    if (cachedData != null && mounted) {
      setState(() {
        _profile = role == 'doctor' ? cachedData['doctor'] : cachedData['nurse'];
        _loading = false;
      });
    }

    try {
      if (mounted) setState(() => _role = role);
      final endpoint = role == 'doctor' ? '/doctor/profile' : '/nurse/profile';
      final response = await http.get(
        Uri.parse('${ApiConfig.baseUrl}$endpoint'),
        headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        // Update cache
        await CacheService.cache(cacheKey, data, ttl: const Duration(minutes: 30));
        
        if (mounted) {
          setState(() {
            _profile = role == 'doctor' ? data['doctor'] : data['nurse'];
            _loading = false;
          });
        }
      } else {
        if (mounted) setState(() => _loading = false);
      }
    } catch (e) {
      print('Error fetching profile: $e');
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final locale = LocaleProvider.of(context);
    final t = locale.t;
    final primaryColor = _role == 'doctor' ? Colors.deepOrange : Colors.indigo;

    if (_loading) return const Center(child: CircularProgressIndicator());
    if (_profile == null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Text("Failed to load profile. Your session may be invalid."),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: () {
                AuthService.logout();
                Navigator.pushAndRemoveUntil(
                  context,
                  MaterialPageRoute(builder: (_) => const LandingScreen()),
                  (route) => false,
                );
              },
              style: ElevatedButton.styleFrom(backgroundColor: Colors.red, foregroundColor: Colors.white),
              child: const Text("Log Out"),
            ),
          ],
        ),
      );
    }

    final name = _profile?['fullName'] ?? 'Unknown User';
    final displayId = _profile?['nurseId'] ?? _profile?['doctorId'] ?? _profile?['uid'] ?? 'N/A';
    final department = _profile?['department'] ?? _profile?['specialty'] ?? 'General';
    final email = _profile?['email'] ?? 'N/A';
    final phone = _profile?['phone'] ?? 'N/A';
    final shift = _profile?['shift'] ?? t('profile.morning_shift');
    final hospital = _profile?['hospital'] ?? _profile?['department'] ?? 'Green Valley Hospital';

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Profile header
        Container(
          padding: const EdgeInsets.all(24),
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: [primaryColor.shade400, primaryColor.shade600]),
            borderRadius: BorderRadius.circular(20),
          ),
          child: Row(
            children: [
              const CircleAvatar(
                radius: 32,
                backgroundColor: Colors.white24,
                child: Icon(Icons.person, size: 36, color: Colors.white),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: Colors.white)),
                    const SizedBox(height: 4),
                    Text('ID: $displayId • $department', style: TextStyle(color: Colors.white.withOpacity(0.8), fontSize: 13)),
                    const SizedBox(height: 4),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3),
                      decoration: BoxDecoration(color: Colors.green.withOpacity(0.3), borderRadius: BorderRadius.circular(8)),
                      child: Text(t('profile.on_shift'), style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 24),

        // Info tiles
        _infoTile(Icons.email_outlined, t('profile.email'), email, primaryColor),
        _infoTile(Icons.phone_outlined, t('profile.phone'), phone, primaryColor),
        _infoTile(Icons.access_time, t('profile.shift'), shift, primaryColor),
        _infoTile(Icons.local_hospital, t('profile.hospital'), hospital, primaryColor),

        const SizedBox(height: 8),

        // Language toggle tile
        GestureDetector(
          onTap: () => locale.toggle(),
          child: Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: primaryColor.shade50,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: primaryColor.shade200),
            ),
            child: Row(
              children: [
                Icon(Icons.language, color: primaryColor, size: 22),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(t('profile.language'), style: TextStyle(fontSize: 11, color: Colors.grey.shade500, fontWeight: FontWeight.w500)),
                      Text(t('lang.current'), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                    ],
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: primaryColor,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Text(t('lang.switch'), style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold)),
                ),
              ],
            ),
          ),
        ),

        const SizedBox(height: 24),

        // Logout button
        SizedBox(
          width: double.infinity,
          child: OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              foregroundColor: Colors.red,
              side: const BorderSide(color: Colors.red),
              padding: const EdgeInsets.symmetric(vertical: 14),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
            ),
            icon: const Icon(Icons.logout),
            label: Text(t('profile.sign_out')),
            onPressed: () {
              AuthService.logout();
              Navigator.pushAndRemoveUntil(
                context,
                MaterialPageRoute(builder: (_) => const LandingScreen()),
                (route) => false,
              );
            },
          ),
        ),
      ],
    );
  }

  Widget _infoTile(IconData icon, String label, String value, MaterialColor primaryColor) {
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.grey.shade50,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.grey.shade200),
      ),
      child: Row(
        children: [
          Icon(icon, color: primaryColor, size: 22),
          const SizedBox(width: 14),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(label, style: TextStyle(fontSize: 11, color: Colors.grey.shade500, fontWeight: FontWeight.w500)),
              Text(value, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
            ],
          ),
        ],
      ),
    );
  }
}
