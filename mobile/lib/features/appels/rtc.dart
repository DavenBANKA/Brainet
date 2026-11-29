// Moteur WebRTC du mobile (appels et lives), même protocole que le site :
// une connexion par participant, signalisation par /api/rtc/signal et le flux
// temps réel (call:signal, live:signal). Celui qui arrive envoie les offres.
import 'dart:async';

import 'package:flutter_webrtc/flutter_webrtc.dart' as rtc;

import '../../core/api.dart';

class Maillage {
  Maillage(this.api, {this.appelId, this.liveId, this.ice = const []});
  final YannApi api;
  final String? appelId, liveId;
  List<dynamic> ice;
  final pairs = <String, rtc.RTCPeerConnection>{};
  final distants = <String, rtc.MediaStream>{};
  rtc.MediaStream? local;
  void Function() onChange = () {};
  final _attente = <String, List<rtc.RTCIceCandidate>>{};
  bool _ferme = false;

  Future<rtc.MediaStream> demarrerLocal({required bool video}) async {
    local = await rtc.navigator.mediaDevices.getUserMedia({
      'audio': {'echoCancellation': true, 'noiseSuppression': true, 'autoGainControl': true},
      'video': video ? {'facingMode': 'user', 'width': {'ideal': 1280}, 'height': {'ideal': 720}} : false,
    });
    onChange();
    return local!;
  }

  Future<void> _envoyer(String a, Map<String, dynamic> data) async {
    try {
      await api.post('/api/rtc/signal', {if (appelId != null) 'callId': appelId, if (liveId != null) 'liveId': liveId, 'to': a, 'data': data});
    } catch (_) {}
  }

  Future<rtc.RTCPeerConnection> _pair(String id, {bool reception = false}) async {
    final existe = pairs[id];
    if (existe != null) return existe;
    final pc = await rtc.createPeerConnection({'iceServers': ice, 'sdpSemantics': 'unified-plan'});
    pairs[id] = pc;
    final l = local;
    if (l != null) {
      for (final t in l.getTracks()) {
        await pc.addTrack(t, l);
      }
    } else if (reception) {
      for (final k in [rtc.RTCRtpMediaType.RTCRtpMediaTypeVideo, rtc.RTCRtpMediaType.RTCRtpMediaTypeAudio]) {
        await pc.addTransceiver(kind: k, init: rtc.RTCRtpTransceiverInit(direction: rtc.TransceiverDirection.RecvOnly));
      }
    }
    pc.onIceCandidate = (c) {
      if (c.candidate == null) return;
      _envoyer(id, {'type': 'candidate', 'candidate': {'candidate': c.candidate, 'sdpMid': c.sdpMid, 'sdpMLineIndex': c.sdpMLineIndex}});
    };
    pc.onTrack = (e) {
      if (e.streams.isNotEmpty) distants[id] = e.streams.first;
      onChange();
    };
    pc.onConnectionState = (s) {
      if (s == rtc.RTCPeerConnectionState.RTCPeerConnectionStateFailed || s == rtc.RTCPeerConnectionState.RTCPeerConnectionStateClosed) retirer(id);
      onChange();
    };
    return pc;
  }

  /// Arrivant : offre vers un participant déjà présent.
  Future<void> appeler(String id) async {
    final pc = await _pair(id);
    final offre = await pc.createOffer({});
    await pc.setLocalDescription(offre);
    await _envoyer(id, {'type': 'offer', 'sdp': offre.sdp});
  }

  Future<void> traiter(String de, Map<String, dynamic> s, {bool reception = false}) async {
    if (_ferme) return;
    final pc = await _pair(de, reception: reception);
    switch (s['type']) {
      case 'offer':
        await pc.setRemoteDescription(rtc.RTCSessionDescription('${s['sdp']}', 'offer'));
        final rep = await pc.createAnswer({});
        await pc.setLocalDescription(rep);
        await _envoyer(de, {'type': 'answer', 'sdp': rep.sdp});
        await _vider(de, pc);
      case 'answer':
        await pc.setRemoteDescription(rtc.RTCSessionDescription('${s['sdp']}', 'answer'));
        await _vider(de, pc);
      case 'candidate':
        final c = s['candidate'] as Map? ?? {};
        final cand = rtc.RTCIceCandidate('${c['candidate'] ?? ''}', c['sdpMid'] as String?, (c['sdpMLineIndex'] as num?)?.toInt());
        if (await pc.getRemoteDescription() != null) {
          await pc.addCandidate(cand).catchError((_) {});
        } else {
          (_attente[de] ??= []).add(cand);
        }
    }
  }

  Future<void> _vider(String de, rtc.RTCPeerConnection pc) async {
    for (final c in _attente.remove(de) ?? const <rtc.RTCIceCandidate>[]) {
      await pc.addCandidate(c).catchError((_) {});
    }
  }

  void retirer(String id) {
    pairs.remove(id)?.close();
    distants.remove(id);
    onChange();
  }

  void micro(bool actif) {
    for (final t in local?.getAudioTracks() ?? const <rtc.MediaStreamTrack>[]) {
      t.enabled = actif;
    }
  }

  void camera(bool actif) {
    for (final t in local?.getVideoTracks() ?? const <rtc.MediaStreamTrack>[]) {
      t.enabled = actif;
    }
  }

  Future<void> retournerCamera() async {
    final t = local?.getVideoTracks();
    if (t != null && t.isNotEmpty) await rtc.Helper.switchCamera(t.first);
  }

  Future<void> hautParleur(bool actif) async {
    try {
      await rtc.Helper.setSpeakerphoneOn(actif);
    } catch (_) {}
  }

  Future<void> fermer() async {
    _ferme = true;
    for (final id in [...pairs.keys]) {
      retirer(id);
    }
    for (final t in local?.getTracks() ?? const <rtc.MediaStreamTrack>[]) {
      await t.stop();
    }
    await local?.dispose();
    local = null;
  }
}
