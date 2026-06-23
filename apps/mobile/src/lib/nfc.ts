import NfcManager, { NfcTech, Ndef } from 'react-native-nfc-manager';

let _started = false;

async function ensureStarted(): Promise<boolean> {
  if (_started) return true;
  try {
    const supported = await NfcManager.isSupported();
    if (!supported) return false;
    await NfcManager.start();
    _started = true;
    return true;
  } catch {
    return false;
  }
}

export async function isNfcSupported(): Promise<boolean> {
  try {
    return await NfcManager.isSupported();
  } catch {
    return false;
  }
}

export async function isNfcEnabled(): Promise<boolean> {
  try {
    const supported = await NfcManager.isSupported();
    if (!supported) return false;
    // isEnabled() is Android-only; on iOS NFC is always enabled when supported
    if (NfcManager.isEnabled) {
      return await NfcManager.isEnabled();
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Write the pass string (payload|signature) as an NDEF text record to an NFC tag.
 * The member taps their phone to a writable NFC tag to "load" their pass onto it.
 * Returns true on success, false on cancel/error.
 */
export async function writePassToNfcTag(passString: string): Promise<boolean> {
  const started = await ensureStarted();
  if (!started) return false;
  try {
    await NfcManager.requestTechnology(NfcTech.Ndef);
    const bytes = Ndef.encodeMessage([Ndef.textRecord(passString)]);
    if (bytes) {
      await NfcManager.ndefHandler.writeNdefMessage(bytes);
    }
    return true;
  } catch {
    return false;
  } finally {
    NfcManager.cancelTechnologyRequest();
  }
}

/**
 * Read an NDEF text record from an NFC tag.
 * Returns the decoded text (payload|signature) or null on cancel/error.
 */
export async function readPassFromNfcTag(): Promise<string | null> {
  const started = await ensureStarted();
  if (!started) return null;
  try {
    await NfcManager.requestTechnology(NfcTech.Ndef);
    const tag = await NfcManager.getTag();
    const records = tag?.ndefMessage;
    if (!records || records.length === 0) return null;
    const firstRecord = records[0];
    // TNF 0x01 = well-known, type 'T' = text record
    const payload = Ndef.text.decodePayload(
      Uint8Array.from(firstRecord.payload as number[])
    );
    return payload ?? null;
  } catch {
    return null;
  } finally {
    NfcManager.cancelTechnologyRequest();
  }
}

export function cancelNfc(): void {
  try {
    NfcManager.cancelTechnologyRequest();
  } catch {
    // ignore
  }
}
