import * as ImagePicker from 'expo-image-picker';

/**
 * Take a photo (camera) or pick one from the gallery, returned as base64 so it
 * can be sent to the vision model. Quality is kept modest to stay small.
 */
export async function captureImage(fromCamera) {
  try {
    const perm = fromCamera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm || !perm.granted) {
      return { error: fromCamera ? 'I need camera permission to do that.' : 'I need permission to see your photos.' };
    }
    const opts = { mediaTypes: ['images'], quality: 0.6, base64: true, allowsEditing: false };
    const res = fromCamera
      ? await ImagePicker.launchCameraAsync(opts)
      : await ImagePicker.launchImageLibraryAsync(opts);
    if (res.canceled) return { canceled: true };
    const a = res.assets && res.assets[0];
    if (!a || !a.base64) return { error: 'I couldn\u2019t read that image.' };
    return { base64: a.base64, mimeType: a.mimeType || 'image/jpeg', uri: a.uri };
  } catch (e) {
    return { error: 'Something went wrong opening the camera/gallery.' };
  }
}
