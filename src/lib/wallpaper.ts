/**
 * Wallpaper import.
 *
 * `expo-image-picker` hands back a URI inside the app's *cache* directory. iOS
 * is free to evict that directory whenever storage gets tight, which would
 * silently blank the planner wallpaper weeks later. So every pick is copied
 * into the documents directory first, and the copy is what we persist.
 */
import { Directory, File, Paths } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

const WALLPAPER_DIR = 'wallpapers';

export type WallpaperPickResult =
  | { status: 'picked'; uri: string; persisted: boolean }
  | { status: 'canceled' }
  | { status: 'error'; message: string };

const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'heic', 'heif', 'webp'];

function extensionFor(asset: ImagePicker.ImagePickerAsset): string {
  const name = asset.fileName ?? asset.uri;
  const match = /\.([a-zA-Z0-9]{2,5})(?:$|\?)/.exec(name);
  const extension = match?.[1]?.toLowerCase();
  if (extension && ALLOWED_EXTENSIONS.includes(extension)) return `.${extension}`;
  return '.jpg';
}

function ensureDirectory(): Directory {
  const directory = new Directory(Paths.document, WALLPAPER_DIR);
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  return directory;
}

/** Opens the photo library, copies the chosen image, and returns the durable URI. */
export async function pickWallpaper(): Promise<WallpaperPickResult> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return {
        status: 'error',
        message: 'PHOTO ACCESS DENIED — ALLOW IT IN iOS SETTINGS, THEN TRY AGAIN.',
      };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.9,
    });

    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return { status: 'canceled' };

    try {
      const directory = ensureDirectory();
      const destination = new File(
        directory,
        `wallpaper-${Date.now()}${extensionFor(asset)}`,
      );
      await new File(asset.uri).copy(destination);
      return { status: 'picked', uri: destination.uri, persisted: true };
    } catch (error) {
      // A cache URI still renders, it just isn't guaranteed to survive. Better a
      // working wallpaper now than a hard failure on an unusual provider URI.
      console.warn('[peso-vault] Could not copy the wallpaper; using the cache URI.', error);
      return { status: 'picked', uri: asset.uri, persisted: false };
    }
  } catch (error) {
    console.warn('[peso-vault] Could not open the photo library.', error);
    return { status: 'error', message: 'COULD NOT OPEN THE PHOTO LIBRARY.' };
  }
}

/** Best-effort delete of a wallpaper we own. Never throws. */
export async function deleteWallpaper(uri: string | null): Promise<void> {
  if (!uri) return;
  if (!uri.startsWith('file://')) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch (error) {
    console.warn('[peso-vault] Could not delete the old wallpaper.', error);
  }
}
