import 'dart:async';

import 'package:connectivity_plus/connectivity_plus.dart';

/// Utility class for connectivity operations
class ConnectivityUtils {
  ConnectivityUtils._();

  /// Check current connectivity status
  static Future<bool> checkConnectivity() async {
    final connectivityResult = await Connectivity().checkConnectivity();
    return !connectivityResult.contains(ConnectivityResult.none);
  }

  /// Listen to connectivity changes
  ///
  /// Returns a stream subscription that should be cancelled when done
  static StreamSubscription<List<ConnectivityResult>> listenToConnectivity(
    void Function(bool isConnected) onConnectivityChanged,
  ) {
    return Connectivity().onConnectivityChanged.listen((result) {
      final isConnected = !result.contains(ConnectivityResult.none);
      onConnectivityChanged(isConnected);
    });
  }
}
