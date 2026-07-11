import 'package:nfc_manager/nfc_manager.dart';

/// Dart port of `apps/mobile/src/lib/nfc.ts` write path (the RN access-pass
/// screen is write-only; NFC reading happens on the partner/staff device,
/// out of scope here). Writes the literal `payload|signature` string as an
/// NDEF text record — same wire format used for the QR code value.
class NfcService {
  Future<bool> isSupported() async {
    try {
      return await NfcManager.instance.isAvailable();
    } catch (_) {
      return false;
    }
  }

  Future<bool> writePassToTag(String passString) async {
    var success = false;
    try {
      await NfcManager.instance.startSession(
        pollingOptions: {NfcPollingOption.iso14443, NfcPollingOption.iso15693},
        onDiscovered: (tag) async {
          try {
            final ndef = Ndef.from(tag);
            if (ndef == null || !ndef.isWritable) {
              await NfcManager.instance.stopSession(errorMessage: 'Tag non compatible NDEF.');
              return;
            }
            final message = NdefMessage([NdefRecord.createText(passString)]);
            await ndef.write(message);
            success = true;
            await NfcManager.instance.stopSession(alertMessage: 'Pass écrit avec succès.');
          } catch (_) {
            await NfcManager.instance.stopSession(errorMessage: "Échec de l'écriture NFC.");
          }
        },
      );
    } catch (_) {
      success = false;
    }
    return success;
  }

  Future<void> cancel() async {
    try {
      await NfcManager.instance.stopSession();
    } catch (_) {
      // No active session — ignore, mirrors `cancelNfc()`'s best-effort semantics.
    }
  }
}
