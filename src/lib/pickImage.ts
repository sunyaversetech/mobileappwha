import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { File } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

/** A picked photo, ready to append to FormData. */
export type PickedImage = { uri: string; name: string; type: string };

/**
 * Longest side of an uploaded photo. Phone photos are 12+ megapixels (3–5 MB
 * each); at this size and quality one is a few hundred KB, so a whole set of
 * photos stays far below the server's 10 MB request limit.
 */
const MAX_EDGE = 1600;
const QUALITY = 0.72;

/** Resized and re-encoded for upload: JPEG for photos, PNG kept for PNGs (logos with transparency). */
async function shrink(a: ImagePicker.ImagePickerAsset): Promise<PickedImage> {
  const png = a.mimeType === 'image/png';
  const context = ImageManipulator.manipulate(a.uri);
  if (Math.max(a.width, a.height) > MAX_EDGE) context.resize(a.width >= a.height ? { width: MAX_EDGE, height: null } : { width: null, height: MAX_EDGE });
  const image = await context.renderAsync();
  const out = await image.saveAsync({ compress: QUALITY, format: png ? SaveFormat.PNG : SaveFormat.JPEG });
  const ext = png ? 'png' : 'jpg';
  return { uri: out.uri, name: `photo-${Date.now()}.${ext}`, type: png ? 'image/png' : 'image/jpeg' };
}

/** Opens the photo library and returns the photo shrunk for upload; null when cancelled or not allowed. */
export async function pickImage(opts: { square?: boolean } = {}): Promise<PickedImage | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsEditing: true,
    aspect: opts.square ? [1, 1] : undefined,
    // Full quality here; shrink() compresses once.
    quality: 1,
  });
  if (res.canceled || !res.assets[0]) return null;
  const a = res.assets[0];
  try {
    return await shrink(a);
  } catch {
    // Upload the original rather than fail the pick.
    const type = a.mimeType ?? 'image/jpeg';
    return { uri: a.uri, name: a.fileName ?? `photo.${type.split('/')[1] ?? 'jpg'}`, type };
  }
}

/**
 * Appends a picked photo to FormData. On phones the app's fetch is Expo's
 * (expo/fetch), which can't send React Native's `{ uri, name, type }` parts
 * (it throws before the request leaves the phone) but reads an expo-file-system
 * File (name, type and bytes). The web needs a Blob.
 */
export async function appendImage(form: FormData, field: string, img: PickedImage) {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(img.uri)).blob();
    form.append(field, blob, img.name);
  } else {
    form.append(field, new File(img.uri) as unknown as Blob, img.name);
  }
}

/**
 * `pick()` with a `picking` flag that stays on from the tap until the photo is
 * ready (the library can take a moment to open, and shrinking takes a moment
 * more); taps while it's on are ignored, so one tap opens one picker.
 */
export function usePickImage() {
  const [picking, setPicking] = useState(false);
  const busy = useRef(false);
  const pick = useCallback(async (opts: { square?: boolean } = {}) => {
    if (busy.current) return null;
    busy.current = true;
    setPicking(true);
    try {
      return await pickImage(opts);
    } finally {
      busy.current = false;
      setPicking(false);
    }
  }, []);
  return { picking, pick };
}
