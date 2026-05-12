import 'dart:io';

import 'package:flutter/material.dart';
import 'package:path_provider/path_provider.dart';
import 'package:permission_handler/permission_handler.dart';

/// Utility class for file download operations
class DownloadUtils {
  DownloadUtils._();

  /// Request storage permission for downloads
  static Future<bool> requestStoragePermission() async {
    if (Platform.isAndroid) {
      debugPrint('📱 [Download] Requesting storage permission (Android)');
      final status = await Permission.storage.request();
      final granted = status.isGranted;
      debugPrint('   Permission granted: $granted');
      return granted;
    }
    debugPrint('📱 [Download] iOS detected - no storage permission needed');
    return true; // iOS doesn't need storage permission
  }

  /// Handle file download
  ///
  /// Returns the path where the file should be downloaded
  static Future<String?> handleDownload(String url) async {
    try {
      debugPrint('📥 [Download] Processing download for: $url');

      // Request storage permission
      final hasPermission = await requestStoragePermission();
      if (!hasPermission) {
        debugPrint('❌ [Download] Permission denied');
        return null;
      }

      // Get download directory
      final directory = Platform.isAndroid
          ? await getExternalStorageDirectory()
          : await getApplicationDocumentsDirectory();

      if (directory == null) {
        debugPrint('❌ [Download] Could not get download directory');
        return null;
      }

      final fileName = url.split('/').last;
      final filePath = '${directory.path}/$fileName';

      debugPrint('✅ [Download] Download path prepared: $filePath');
      debugPrint('   Directory: ${directory.path}');
      debugPrint('   File name: $fileName');

      return filePath;
    } catch (e) {
      debugPrint('❌ [Download] Error: $e');
      return null;
    }
  }

  /// Show download notification
  static void showDownloadNotification(
    BuildContext context,
    String message, {
    bool isError = false,
  }) {
    if (!context.mounted) return;

    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        duration: const Duration(seconds: 2),
        backgroundColor: isError ? Colors.red : null,
      ),
    );
  }
}
