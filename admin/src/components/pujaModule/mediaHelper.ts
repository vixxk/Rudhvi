import { uploadMediaToS3 } from '../../utils/s3';

/**
 * Uploads an image or video File to AWS S3 with data-URL fallback for offline dev environments.
 */
export async function uploadAdminMedia(
  file: File,
  folder: string
): Promise<{ url: string; key: string; name: string }> {
  try {
    return await uploadMediaToS3(file, folder);
  } catch (err) {
    console.warn('S3 upload fallback:', err);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
    return { url: dataUrl, key: '', name: file.name };
  }
}

export function reorderArrayItem<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (toIndex < 0 || toIndex >= list.length || fromIndex === toIndex) return list;
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

