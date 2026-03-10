import 'package:flutter/material.dart';
import 'locale/app_locale.dart';
import 'screens/landing_screen.dart';

void main() {
  runApp(const MedAdhereApp());
}

class MedAdhereApp extends StatefulWidget {
  const MedAdhereApp({super.key});

  @override
  State<MedAdhereApp> createState() => _MedAdhereAppState();
}

class _MedAdhereAppState extends State<MedAdhereApp> {
  final AppLocale _locale = AppLocale();

  @override
  void initState() {
    super.initState();
    _locale.addListener(() => setState(() {}));
  }

  @override
  Widget build(BuildContext context) {
    return LocaleProvider(
      locale: _locale,
      child: MaterialApp(
        title: 'MedAdhere',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          colorScheme: ColorScheme.fromSeed(
            seedColor: Colors.teal,
            brightness: Brightness.light,
          ),
          useMaterial3: true,
          fontFamily: 'Roboto',
          cardTheme: CardThemeData(
            elevation: 2,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
          ),
          appBarTheme: const AppBarTheme(
            centerTitle: true,
            elevation: 0,
          ),
          inputDecorationTheme: InputDecorationTheme(
            filled: true,
            fillColor: Colors.grey.shade50,
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: BorderSide.none,
            ),
            enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: BorderSide(color: Colors.grey.shade200),
            ),
            focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(14),
              borderSide: const BorderSide(color: Colors.teal, width: 2),
            ),
            contentPadding: const EdgeInsets.symmetric(horizontal: 20, vertical: 16),
          ),
          elevatedButtonTheme: ElevatedButtonThemeData(
            style: ElevatedButton.styleFrom(
              padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 16),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
              textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
            ),
          ),
        ),
        home: const LandingScreen(),
      ),
    );
  }
}

/// InheritedWidget to provide AppLocale to the entire widget tree.
class LocaleProvider extends InheritedNotifier<AppLocale> {
  const LocaleProvider({super.key, required AppLocale locale, required super.child})
      : super(notifier: locale);

  static AppLocale of(BuildContext context) {
    return context.dependOnInheritedWidgetOfExactType<LocaleProvider>()!.notifier!;
  }
}
