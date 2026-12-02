import java.util.Properties

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// The local demo has no Firebase project. Team builds supply this public config.
if (file("google-services.json").exists()) {
    apply(plugin = "com.google.gms.google-services")
}

// Clé d'envoi Play Store : android/key.properties (jamais versionné), sinon clé de débogage.
val cleEnvoi = Properties().apply {
    val f = rootProject.file("key.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

android {
    namespace = "com.yann.app"
    compileSdk = maxOf(flutter.compileSdkVersion, 37) // flutter_local_notifications
    ndkVersion = flutter.ndkVersion

    compileOptions {
        isCoreLibraryDesugaringEnabled = true // flutter_local_notifications
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "com.yann.app"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = maxOf(flutter.minSdkVersion, 23) // flutter_webrtc (appels, lives)
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        if (cleEnvoi.getProperty("storeFile") != null) {
            create("release") {
                storeFile = file(cleEnvoi.getProperty("storeFile"))
                storePassword = cleEnvoi.getProperty("storePassword")
                keyAlias = cleEnvoi.getProperty("keyAlias")
                keyPassword = cleEnvoi.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            // Pas de réduction R8 : des plugins (shared_preferences, path_provider…)
            // sont appelés depuis Dart par JNI avec les noms Java/Kotlin exacts ;
            // R8 renommait ou supprimait ces classes (NoSuchMethodError,
            // ClassNotFoundException au démarrage).
            isMinifyEnabled = false
            isShrinkResources = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.5")
    // Chiffre sur l'icône de l'application selon le lanceur du téléphone.
    implementation("me.leolin:ShortcutBadger:1.1.22@aar")
}
