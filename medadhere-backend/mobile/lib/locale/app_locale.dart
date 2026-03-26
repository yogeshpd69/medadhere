import 'package:flutter/material.dart';

class AppLocale extends ChangeNotifier {
  String _lang = 'en';

  String get lang => _lang;
  bool get isNepali => _lang == 'ne';

  void toggle() {
    _lang = _lang == 'en' ? 'ne' : 'en';
    notifyListeners();
  }

  void setLang(String newLang) {
    _lang = newLang;
    notifyListeners();
  }

  String t(String key) {
    final map = _lang == 'ne' ? _ne : _en;
    return map[key] ?? key;
  }
}

// ─── English Strings ──────────────────────────────────────────
const _en = {
  // Landing
  'app.name': 'MedAdhere',
  'app.tagline': 'Cloud-Based Medication Adherence Monitoring',
  'landing.subtitle': 'Your health, our priority',
  'landing.select_role': 'SELECT YOUR ROLE',
  'landing.nurse': 'Nurse',
  'landing.doctor': 'Doctor',
  'landing.patient': 'Patient',
  'landing.nurse_desc': 'Manage patients & log doses',
  'landing.doctor_desc': 'Review Cardex & prescribe',
  'landing.patient_desc': 'Track medications & health',
  'landing.continue': 'Continue',

  // Emergency
  'emergency.sos': 'Emergency SOS',
  'emergency.confirm_title': 'Trigger Emergency?',
  'emergency.confirm_desc': 'This will alert all on-duty nurses and doctors immediately.',
  'emergency.sending': 'Sending SOS...',
  'emergency.sent': 'Emergency alert triggered!',

  // Login
  'login.nurse_portal': 'Nurse Portal',
  'login.doctor_portal': 'Doctor Portal',
  'login.patient_portal': 'Patient Portal',
  'login.sign_in': 'Sign In to MedAdhere',
  'login.nurse_id': 'Nurse ID',
  'login.doctor_id': 'Doctor ID',
  'login.patient_id': 'Patient ID',
  'login.password': 'Password',
  'login.btn': 'Sign In',
  'login.contact_supervisor': 'Contact your supervisor for credentials',
  'login.fill_fields': 'Please fill in all fields',

  // Nurse Dashboard
  'nurse.dashboard': 'Nurse Dashboard',
  'nurse.patients': 'Assigned Patients',
  'nurse.tasks': "Today's Tasks",
  'nurse.notifications': 'Notifications',
  'nurse.profile': 'My Profile',
  'nurse.tab.patients': 'Patients',
  'nurse.tab.tasks': 'Tasks',
  'nurse.tab.alerts': 'Alerts',
  'nurse.tab.profile': 'Profile',
  'nurse.total': 'Total',
  'nurse.critical': 'Critical',
  'nurse.pending': 'Pending',
  'nurse.patient_list': 'Patient List',
  'nurse.log_dose': 'Log Dose for',
  'nurse.pending_doses': 'Pending Doses',
  'nurse.dose_due': 'Dose due at scheduled time',
  'nurse.log': 'Log',
  'nurse.dose_logged': 'Dose logged for',
  'nurse.medication': 'Medication',

  // Nurse Tasks
  'tasks.progress': "Today's Progress",
  'tasks.completed': 'Completed',
  'tasks.overdue': 'Overdue',
  'tasks.upcoming': 'Upcoming',

  // Nurse Profile
  'profile.email': 'Email',
  'profile.phone': 'Phone',
  'profile.shift': 'Shift',
  'profile.hospital': 'Hospital',
  'profile.language': 'Language',
  'profile.sign_out': 'Sign Out',
  'profile.on_shift': 'On Shift',
  'profile.morning_shift': 'Morning (6 AM – 2 PM)',

  // Patient Dashboard
  'patient.dashboard': 'My Health Dashboard',
  'patient.schedule': 'My Medications',
  'patient.reports': 'Reports',
  'patient.notifications': 'Notifications',
  'patient.profile': 'Profile',
  'patient.tab.schedule': 'Schedule',
  'patient.tab.reports': 'Reports',
  'patient.tab.alerts': 'Alerts',
  'patient.tab.profile': 'Profile',

  // Patient Schedule
  'schedule.adherence': 'Weekly Adherence',
  'schedule.great_job': 'Great job! Keep it up',
  'schedule.today_meds': "Today's Medications",
  'schedule.total': 'total',
  'schedule.taken': 'Taken',
  'schedule.pending': 'Pending',
  'schedule.tomorrow': 'Tomorrow',
  'schedule.meds_scheduled': 'medications scheduled',
  'schedule.after_breakfast': 'After breakfast',
  'schedule.with_water': 'With water',
  'schedule.before_dinner': 'Before dinner',

  // Patient Reports
  'reports.your_docs': 'Your Documents',
  'reports.desc': 'Reports uploaded by your supervisor appear here',
  'reports.recent': 'Recent Reports',
  'reports.by': 'By',

  // Notifications
  'notif.unread': 'unread',
  'notif.mark_all': 'Mark all read',
  'notif.no_new': 'No new notifications',

  // Patient Profile
  'pprofile.dob': 'Date of Birth',
  'pprofile.blood': 'Blood Type',
  'pprofile.emergency': 'Emergency Contact',
  'pprofile.assigned_nurse': 'Assigned Nurse',
  'pprofile.active': 'Active',

  // Chatbot
  'chatbot.nurse_title': 'Clinical AI Assistant',
  'chatbot.patient_title': 'Health Assistant',
  'chatbot.disclaimer': 'AI provides general information, not a medical diagnosis.',
  'chatbot.nurse_hint': 'Ask about clinical terms...',
  'chatbot.patient_hint': 'Ask about a medication or report...',
  'chatbot.thinking': 'Thinking...',
  'chatbot.ai_assistant': 'AI Assistant',
  'chatbot.history_title': 'AI Assistant History',
  'chatbot.no_chats': 'No conversations yet',
  'chatbot.start_new': 'Start New Chat',
  'chatbot.new_conv': 'New Conversation',
  'chatbot.today': 'Today',
  'chatbot.yesterday': 'Yesterday',

  // Language
  'lang.english': 'English',
  'lang.nepali': 'नेपाली',
  'lang.current': 'English',
  'lang.switch': 'Switch to नेपाली',
};

// ─── Nepali Strings ───────────────────────────────────────────
const _ne = {
  // Landing
  'app.name': 'MedAdhere',
  'app.tagline': 'क्लाउड-आधारित औषधि पालना निगरानी प्रणाली',
  'landing.subtitle': 'तपाईंको स्वास्थ्य, हाम्रो प्राथमिकता',
  'landing.select_role': 'आफ्नो भूमिका छान्नुहोस्',
  'landing.nurse': 'नर्स',
  'landing.doctor': 'डाक्टर',
  'landing.patient': 'बिरामी',
  'landing.nurse_desc': 'बिरामीहरू व्यवस्थापन र खुराक दर्ता',
  'landing.doctor_desc': 'औषधि तालिका समीक्षा र निर्धारण',
  'landing.patient_desc': 'औषधि र स्वास्थ्य ट्र्याक गर्नुहोस्',
  'landing.continue': 'जारी राख्नुहोस्',

  // Emergency
  'emergency.sos': 'आपतकालीन SOS',
  'emergency.confirm_title': 'आपतकालीन अवस्था सुरु गर्ने?',
  'emergency.confirm_desc': 'यसले सबै ड्युटीमा रहेका नर्स र डाक्टरहरूलाई तुरुन्तै सूचित गर्नेछ।',
  'emergency.sending': 'सूचना पठाउँदै...',
  'emergency.sent': 'आपतकालीन सूचना पठाइयो!',

  // Login
  'login.nurse_portal': 'नर्स पोर्टल',
  'login.doctor_portal': 'डाक्टर पोर्टल',
  'login.patient_portal': 'बिरामी पोर्टल',
  'login.sign_in': 'MedAdhere मा साइन इन गर्नुहोस्',
  'login.nurse_id': 'नर्स ID',
  'login.doctor_id': 'डाक्टर ID',
  'login.patient_id': 'बिरामी ID',
  'login.password': 'पासवर्ड',
  'login.btn': 'साइन इन',
  'login.contact_supervisor': 'प्रमाणपत्रका लागि पर्यवेक्षकलाई सम्पर्क गर्नुहोस्',
  'login.fill_fields': 'कृपया सबै फिल्डहरू भर्नुहोस्',

  // Nurse Dashboard
  'nurse.dashboard': 'नर्स ड्यासबोर्ड',
  'nurse.patients': 'तोकिएका बिरामीहरू',
  'nurse.tasks': 'आजका कार्यहरू',
  'nurse.notifications': 'सूचनाहरू',
  'nurse.profile': 'मेरो प्रोफाइल',
  'nurse.tab.patients': 'बिरामीहरू',
  'nurse.tab.tasks': 'कार्यहरू',
  'nurse.tab.alerts': 'अलर्टहरू',
  'nurse.tab.profile': 'प्रोफाइल',
  'nurse.total': 'कुल',
  'nurse.critical': 'गम्भीर',
  'nurse.pending': 'बाँकी',
  'nurse.patient_list': 'बिरामी सूची',
  'nurse.log_dose': 'खुराक दर्ता:',
  'nurse.pending_doses': 'बाँकी खुराकहरू',
  'nurse.dose_due': 'तालिका अनुसार खुराक दिनुपर्छ',
  'nurse.log': 'दर्ता',
  'nurse.dose_logged': 'खुराक दर्ता भयो:',
  'nurse.medication': 'औषधि',

  // Nurse Tasks
  'tasks.progress': 'आजको प्रगति',
  'tasks.completed': 'सम्पन्न',
  'tasks.overdue': 'ढिलो',
  'tasks.upcoming': 'आगामी',

  // Nurse Profile
  'profile.email': 'इमेल',
  'profile.phone': 'फोन',
  'profile.shift': 'शिफ्ट',
  'profile.hospital': 'अस्पताल',
  'profile.language': 'भाषा',
  'profile.sign_out': 'साइन आउट',
  'profile.on_shift': 'शिफ्टमा',
  'profile.morning_shift': 'बिहानको (६ बजे – २ बजे)',

  // Patient Dashboard
  'patient.dashboard': 'मेरो स्वास्थ्य ड्यासबोर्ड',
  'patient.schedule': 'मेरा औषधिहरू',
  'patient.reports': 'रिपोर्टहरू',
  'patient.notifications': 'सूचनाहरू',
  'patient.profile': 'प्रोफाइल',
  'patient.tab.schedule': 'तालिका',
  'patient.tab.reports': 'रिपोर्ट',
  'patient.tab.alerts': 'अलर्ट',
  'patient.tab.profile': 'प्रोफाइल',

  // Patient Schedule
  'schedule.adherence': 'साप्ताहिक पालना',
  'schedule.great_job': 'राम्रो काम! जारी राख्नुहोस्',
  'schedule.today_meds': 'आजको औषधि',
  'schedule.total': 'कुल',
  'schedule.taken': 'लिइयो',
  'schedule.pending': 'बाँकी',
  'schedule.tomorrow': 'भोलि',
  'schedule.meds_scheduled': 'औषधि तालिकामा छ',
  'schedule.after_breakfast': 'बिहानको खाना पछि',
  'schedule.with_water': 'पानीसँग',
  'schedule.before_dinner': 'बेलुकाको खाना अघि',

  // Patient Reports
  'reports.your_docs': 'तपाईंका कागजातहरू',
  'reports.desc': 'पर्यवेक्षकले अपलोड गरेका रिपोर्टहरू यहाँ देखिन्छन्',
  'reports.recent': 'हालका रिपोर्टहरू',
  'reports.by': 'द्वारा',

  // Notifications
  'notif.unread': 'नपढिएको',
  'notif.mark_all': 'सबै पढिएको चिन्ह लगाउनुहोस्',
  'notif.no_new': 'नयाँ सूचना छैन',

  // Patient Profile
  'pprofile.dob': 'जन्म मिति',
  'pprofile.blood': 'रक्त समूह',
  'pprofile.emergency': 'आपतकालीन सम्पर्क',
  'pprofile.assigned_nurse': 'तोकिएको नर्स',
  'pprofile.active': 'सक्रिय',

  // Chatbot
  'chatbot.nurse_title': 'क्लिनिकल AI सहायक',
  'chatbot.patient_title': 'स्वास्थ्य सहायक',
  'chatbot.disclaimer': 'AI ले सामान्य जानकारी दिन्छ, चिकित्सा निदान होइन।',
  'chatbot.nurse_hint': 'क्लिनिकल शब्दहरू बारे सोध्नुहोस्...',
  'chatbot.patient_hint': 'औषधि वा रिपोर्ट बारे सोध्नुहोस्...',
  'chatbot.thinking': 'सोच्दै...',
  'chatbot.ai_assistant': 'AI सहायक',
  'chatbot.history_title': 'AI सहायक इतिहास',
  'chatbot.no_chats': 'अझै कुनै कुराकानी छैन',
  'chatbot.start_new': 'नयाँ च्याट सुरु गर्नुहोस्',
  'chatbot.new_conv': 'नयाँ कुराकानी',
  'chatbot.today': 'आज',
  'chatbot.yesterday': 'हिजो',

  // Language
  'lang.english': 'English',
  'lang.nepali': 'नेपाली',
  'lang.current': 'नेपाली',
  'lang.switch': 'Switch to English',
};

/// InheritedWidget to provide AppLocale to the entire widget tree.
class LocaleProvider extends InheritedNotifier<AppLocale> {
  const LocaleProvider({super.key, required AppLocale locale, required super.child})
      : super(notifier: locale);

  static AppLocale of(BuildContext context) {
    final provider = context.dependOnInheritedWidgetOfExactType<LocaleProvider>();
    if (provider == null) {
      throw Exception("LocaleProvider not found in context. Make sure the app is wrapped in LocaleProvider.");
    }
    return provider.notifier!;
  }
}
