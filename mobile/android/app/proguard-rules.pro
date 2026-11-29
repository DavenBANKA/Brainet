# Plugins appelés depuis Dart par JNI (jnigen) : R8 ne doit ni renommer ni
# supprimer leurs classes et méthodes, ni les types de leurs signatures
# (dont kotlin.coroutines.Continuation des fonctions « suspend »), sinon
# NoSuchMethodError au démarrage (shared_preferences, path_provider).
-keep class io.flutter.plugins.sharedpreferences.** { *; }
-keep class io.flutter.plugins.pathprovider.** { *; }
-keep class com.github.dart_lang.jni.** { *; }
-keep class com.github.dart_lang.jni_flutter.** { *; }
-keep class kotlin.coroutines.Continuation { *; }
-keep class kotlin.coroutines.CoroutineContext { *; }
-keep class kotlin.Unit { *; }
-keep class kotlin.jvm.functions.** { *; }
# Appels vidéo (flutter_webrtc) et notifications locales.
-keep class org.webrtc.** { *; }
-keep class com.cloudwebrtc.webrtc.** { *; }
-keep class com.dexterous.** { *; }
