import 'package:flutter/foundation.dart';

bool get isIosPreview => !kIsWeb && defaultTargetPlatform == TargetPlatform.iOS;

bool get isIosStoreBuild =>
    isIosPreview &&
    (kReleaseMode ||
        const bool.fromEnvironment('ANIDECK_IOS_STORE', defaultValue: true));
