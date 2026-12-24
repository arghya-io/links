import JSZip from "jszip";

export interface ParsedApkInfo {
  packageName: string;
  versionName: string;
  versionCode: number;
  minSdk: number | null;
  targetSdk: number | null;
  permissions: string[];
  fileSizeBytes: number;
}

const SDK_TO_ANDROID: Record<number, string> = {
  21: "Android 5.0",
  22: "Android 5.1",
  23: "Android 6.0",
  24: "Android 7.0",
  25: "Android 7.1",
  26: "Android 8.0",
  27: "Android 8.1",
  28: "Android 9",
  29: "Android 10",
  30: "Android 11",
  31: "Android 12",
  32: "Android 12L",
  33: "Android 13",
  34: "Android 14",
  35: "Android 15",
  36: "Android 16",
};

export function sdkLabel(sdk: number | null): string {
  if (!sdk) return "Unknown";
  return SDK_TO_ANDROID[sdk] ? `${SDK_TO_ANDROID[sdk]} (API ${sdk})` : `API ${sdk}`;
}

export interface PermissionMeta {
  label: string;
  description: string;
  sensitive?: boolean;
}

const PERMISSION_MAP: Record<string, PermissionMeta> = {
  "android.permission.INTERNET": {
    label: "Internet Access",
    description: "Syncs accounts, groups, and cloud data over Wi-Fi or mobile data.",
  },
  "android.permission.ACCESS_NETWORK_STATE": {
    label: "Network Status",
    description: "Checks whether the device is online before syncing.",
  },
  "android.permission.POST_NOTIFICATIONS": {
    label: "Notifications",
    description: "Sends reminders, split updates, and chat alerts.",
  },
  "android.permission.VIBRATE": {
    label: "Vibration / Haptics",
    description: "Provides subtle tactile feedback on taps and alerts.",
  },
  "android.permission.CAMERA": {
    label: "Camera",
    description: "Captures receipts, QR codes, or profile photos.",
    sensitive: true,
  },
  "android.permission.READ_EXTERNAL_STORAGE": {
    label: "Read Storage",
    description: "Imports backup files or images from your device.",
    sensitive: true,
  },
  "android.permission.WRITE_EXTERNAL_STORAGE": {
    label: "Write Storage",
    description: "Saves exported backups or reports to your device.",
    sensitive: true,
  },
  "android.permission.READ_MEDIA_IMAGES": {
    label: "Read Images",
    description: "Selects photos or receipts from your gallery.",
    sensitive: true,
  },
  "android.permission.READ_SMS": {
    label: "Read SMS",
    description: "Reads SMS messages (Play Protect may flag sideloaded APKs).",
    sensitive: true,
  },
  "android.permission.RECEIVE_SMS": {
    label: "Receive SMS",
    description: "Listens for incoming SMS (Play Protect may flag sideloaded APKs).",
    sensitive: true,
  },
  "android.permission.BIND_NOTIFICATION_LISTENER_SERVICE": {
    label: "Notification Listener",
    description: "Reads notifications from other apps (may trigger Play Protect warnings).",
    sensitive: true,
  },
  "android.permission.REQUEST_INSTALL_PACKAGES": {
    label: "Install Packages",
    description: "Allows prompting in-app APK updates.",
    sensitive: true,
  },
  "android.permission.USE_BIOMETRIC": {
    label: "Biometrics",
    description: "Supports fingerprint or face unlock.",
  },
  "android.permission.ACCESS_FINE_LOCATION": {
    label: "Precise Location",
    description: "Accesses GPS location when actively used.",
    sensitive: true,
  },
};

export function describePermission(raw: string): PermissionMeta {
  if (PERMISSION_MAP[raw]) return PERMISSION_MAP[raw];
  const short = raw.replace(/^android\.permission\./, "").replace(/_/g, " ");
  const label = short
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
  return { label, description: raw };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// Binary Android XML (AXML) parser for AndroidManifest.xml
const CHUNK_STRING_POOL = 0x0001;
const CHUNK_XML_START_ELEMENT = 0x0102;
const TYPE_STRING = 0x03;
const TYPE_INT_DEC = 0x10;
const TYPE_INT_HEX = 0x11;

function decodeStringPool(view: DataView, offset: number): string[] {
  const stringCount = view.getUint32(offset + 8, true);
  const flags = view.getUint32(offset + 16, true);
  const stringsStart = view.getUint32(offset + 20, true);
  const isUtf8 = (flags & 0x100) !== 0;

  const offsets: number[] = [];
  for (let i = 0; i < stringCount; i++) {
    offsets.push(view.getUint32(offset + 28 + i * 4, true));
  }

  const poolBase = offset + stringsStart;
  const decoderUtf8 = new TextDecoder("utf-8");
  const decoderUtf16 = new TextDecoder("utf-16le");
  const result: string[] = [];

  for (let i = 0; i < stringCount; i++) {
    let p = poolBase + offsets[i];
    if (isUtf8) {
      // UTF-16 length (1 or 2 bytes)
      let len16 = view.getUint8(p++);
      if (len16 & 0x80) len16 = ((len16 & 0x7f) << 8) | view.getUint8(p++);
      // UTF-8 byte length (1 or 2 bytes)
      let byteLen = view.getUint8(p++);
      if (byteLen & 0x80) byteLen = ((byteLen & 0x7f) << 8) | view.getUint8(p++);
      const slice = new Uint8Array(view.buffer, view.byteOffset + p, Math.max(0, byteLen));
      result.push(decoderUtf8.decode(slice));
    } else {
      let charLen = view.getUint16(p, true);
      p += 2;
      if (charLen & 0x8000) {
        charLen = ((charLen & 0x7fff) << 16) | view.getUint16(p, true);
        p += 2;
      }
      const slice = new Uint8Array(view.buffer, view.byteOffset + p, Math.max(0, charLen * 2));
      result.push(decoderUtf16.decode(slice));
    }
  }

  return result;
}

function parseAxmlManifest(buf: ArrayBuffer): Omit<ParsedApkInfo, "fileSizeBytes"> {
  const view = new DataView(buf);
  if (view.byteLength < 8) {
    throw new Error("AndroidManifest.xml is too small or corrupted.");
  }

  let offset = 8; // skip XML header (type=0x0003, headerSize=8, fileSize)
  let strings: string[] = [];

  let packageName = "";
  let versionName = "";
  let versionCode = 0;
  let minSdk: number | null = null;
  let targetSdk: number | null = null;
  const perms = new Set<string>();

  while (offset + 8 <= view.byteLength) {
    const chunkType = view.getUint16(offset, true);
    const chunkSize = view.getUint32(offset + 4, true);
    if (chunkSize < 8 || offset + chunkSize > view.byteLength) break;

    if (chunkType === CHUNK_STRING_POOL) {
      strings = decodeStringPool(view, offset);
    } else if (chunkType === CHUNK_XML_START_ELEMENT) {
      const nameIdx = view.getInt32(offset + 20, true);
      const attrStart = view.getUint16(offset + 24, true);
      const attrSize = view.getUint16(offset + 26, true);
      const attrCount = view.getUint16(offset + 28, true);
      const tag = strings[nameIdx] ?? "";

      const attrs: Record<string, string | number> = {};
      let attrOffset = offset + 16 + attrStart;
      for (let i = 0; i < attrCount; i++) {
        if (attrOffset + 20 > view.byteLength) break;
        const aNameIdx = view.getInt32(attrOffset + 4, true);
        const rawValueIdx = view.getInt32(attrOffset + 8, true);
        const dataType = view.getUint8(attrOffset + 15);
        const data = view.getInt32(attrOffset + 16, true);
        const aName = strings[aNameIdx] ?? "";

        if (rawValueIdx >= 0 && strings[rawValueIdx] !== undefined) {
          attrs[aName] = strings[rawValueIdx];
        } else if (dataType === TYPE_STRING && data >= 0 && strings[data] !== undefined) {
          attrs[aName] = strings[data];
        } else if (dataType === TYPE_INT_DEC || dataType === TYPE_INT_HEX) {
          attrs[aName] = data;
        }
        attrOffset += attrSize || 20;
      }

      if (tag === "manifest") {
        if (typeof attrs.package === "string") packageName = attrs.package;
        if (attrs.versionName !== undefined) versionName = String(attrs.versionName);
        if (typeof attrs.versionCode === "number") versionCode = attrs.versionCode;
        else if (typeof attrs.versionCode === "string") versionCode = Number(attrs.versionCode) || 0;
      } else if (tag === "uses-sdk") {
        if (typeof attrs.minSdkVersion === "number") minSdk = attrs.minSdkVersion;
        if (typeof attrs.targetSdkVersion === "number") targetSdk = attrs.targetSdkVersion;
      } else if (tag === "uses-permission" || tag === "uses-permission-sdk-23") {
        if (typeof attrs.name === "string" && attrs.name.length > 0) {
          perms.add(attrs.name);
        }
      }
    }

    offset += chunkSize;
  }

  if (!packageName) {
    throw new Error("Could not read package name from AndroidManifest.xml.");
  }

  return {
    packageName,
    versionName: versionName || String(versionCode || "1.0.0"),
    versionCode,
    minSdk,
    targetSdk,
    permissions: Array.from(perms).sort(),
  };
}

/** Reads version, SDK range, package name, and permissions directly from an APK file in the browser. */
export async function parseApkFile(file: File): Promise<ParsedApkInfo> {
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const manifestEntry = zip.file("AndroidManifest.xml");
  if (!manifestEntry) {
    throw new Error("No AndroidManifest.xml found inside this APK.");
  }
  const buf = await manifestEntry.async("arraybuffer");
  const parsed = parseAxmlManifest(buf);
  return {
    ...parsed,
    fileSizeBytes: file.size,
  };
}
