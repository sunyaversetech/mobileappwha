import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

/** A picked photo, ready to append to FormData. */
export type PickedImage = { uri: string; name: string; type: string };

/** Opens the photo library; resolves to null when cancelled or not allowed. */
export async function pickImage(opts: { square?: boolean } = {}): Promise<PickedImage | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) return null;
  const res = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: 'images',
    allowsEditing: true,
    aspect: opts.square ? [1, 1] : undefined,
    quality: 0.8,
  });
  if (res.canceled || !res.assets[0]) return null;
  const a = res.assets[0];
  const type = a.mimeType ?? 'image/jpeg';
  return { uri: a.uri, name: a.fileName ?? `photo.${type.split('/')[1] ?? 'jpg'}`, type };
}

/** Appends a picked photo to FormData (React Native takes `{uri,name,type}`; the web needs a Blob). */
export async function appendImage(form: FormData, field: string, img: PickedImage) {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(img.uri)).blob();
    form.append(field, blob, img.name);
  } else {
    form.append(field, img as unknown as Blob);
  }
}
