import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kIsWeb, TargetPlatform;

/// Default [FirebaseOptions] for use with your Firebase apps.
///
/// Example:
/// ```dart
/// import 'firebase_options.dart';
/// // ...
/// await Firebase.initializeApp(
///   options: DefaultFirebaseOptions.currentPlatform,
/// );
/// ```
class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      return web;
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        return ios;
      default:
        throw UnsupportedError(
          'DefaultFirebaseOptions are not supported for this platform.',
        );
    }
  }

  static const FirebaseOptions web = FirebaseOptions(
    apiKey: 'AIzaSyC_9wsjA1BSZIRBLJabVJWdEmnDor7QrRE',
    appId: '1:11127831685:web:6ce14890b48de1ea377dec',
    messagingSenderId: '11127831685',
    projectId: 'medadhere-b7680',
    authDomain: 'medadhere-b7680.firebaseapp.com',
    storageBucket: 'medadhere-b7680.appspot.com',
  );

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyC_9wsjA1BSZIRBLJabVJWdEmnDor7QrRE',
    appId: '1:11127831685:android:0e0497ab2ee39fd9377dec', // TODO: Create Android app in Firebase (Package: com.example.medadhere_app)
    messagingSenderId: '11127831685',
    projectId: 'medadhere-b7680',
    storageBucket: 'medadhere-b7680.appspot.com',
  );

  static const FirebaseOptions ios = FirebaseOptions(
    apiKey: 'AIzaSyC_9wsjA1BSZIRBLJabVJWdEmnDor7QrRE',
    appId: '1:11127831685:ios:YOUR_IOS_ID', // TODO: Create iOS app in Firebase (Bundle ID: com.example.medadhereApp)
    messagingSenderId: '11127831685',
    projectId: 'medadhere-b7680',
    storageBucket: 'medadhere-b7680.appspot.com',
    iosBundleId: 'com.example.medadhereApp',
  );
}
