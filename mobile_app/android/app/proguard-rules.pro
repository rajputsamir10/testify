# Flutter wrapper
-keep class io.flutter.app.** { *; }
-keep class io.flutter.plugin.** { *; }
-keep class io.flutter.util.** { *; }
-keep class io.flutter.view.** { *; }
-keep class io.flutter.** { *; }
-keep class io.flutter.plugins.** { *; }
-dontwarn io.flutter.embedding.**

# WorkManager - keep entry points from being stripped by R8
-keep class androidx.work.** { *; }
-keep class dev.fluttercommunity.workmanager.** { *; }
-keepnames class * implements androidx.work.ListenableWorker
-keepclassmembers class * implements androidx.work.ListenableWorker {
    public <init>(android.content.Context, androidx.work.WorkerParameters);
}

# Cashfree SDK
-keep class com.cashfree.** { *; }
-dontwarn com.cashfree.**

# Riverpod / Dart VM entry points
-keep @interface dart.vm.entrypoint.**
-keepclassmembers class * {
    @dart.vm.entrypoint <methods>;
}

# Camera / CameraX
-keep class androidx.camera.** { *; }
-dontwarn androidx.camera.**

# Google ML Kit Face Detection
-keep class com.google.mlkit.** { *; }
-dontwarn com.google.mlkit.**

# Flutter Secure Storage
-keep class com.it_nomads.fluttersecurestorage.** { *; }

# Flutter Local Notifications
-keep class com.dexterous.flutterlocalnotifications.** { *; }

# Kotlin serialization / coroutines
-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt
-keepclassmembers class kotlinx.coroutines.** { volatile <fields>; }

# General - keep model classes
-keepattributes Signature
-keepattributes SourceFile,LineNumberTable
-keep public class * extends java.lang.Exception
