import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';

export async function saveImage(base64Data: string, fileName: string): Promise<string> {
  try {
    const savedFile = await Filesystem.writeFile({
      path: `eruditor/${fileName}`,
      data: base64Data,
      directory: Directory.Data,
      recursive: true,
    });
    return savedFile.uri;
  } catch (error) {
    console.error('Erro ao salvar imagem:', error);
    throw error;
  }
}

export async function movePhotoToPermanent(tempPath: string | undefined): Promise<string> {
  if (!tempPath) return '';

  try {
    if (tempPath.startsWith('data:image')) {
      const base64Data = tempPath.split(',')[1] || tempPath;
      const fileName = `photo_${Date.now()}.jpeg`;
      return await saveImage(base64Data, fileName);
    }

    const fileData = await Filesystem.readFile({
      path: tempPath,
    });

    const base64Data = fileData.data as string;
    const fileName = `photo_${Date.now()}.jpeg`;
    return await saveImage(base64Data, fileName);
  } catch (error) {
    console.error('Erro ao mover foto:', error);
    throw error;
  }
}

export async function loadImageAsBase64(filePath: string): Promise<string> {
  try {
    const fileData = await Filesystem.readFile({
      path: filePath,
    });

    const base64Data = fileData.data as string;
    return `data:image/jpeg;base64,${base64Data}`;
  } catch (error) {
    console.error('Erro ao carregar imagem:', error);
    return '';
  }
}

export function hasCameraSupport(): boolean {
  const platform = Capacitor.getPlatform();
  return platform === 'android' || platform === 'ios';
}

export async function deleteImage(filePath: string): Promise<void> {
  try {
    await Filesystem.deleteFile({
      path: filePath,
    });
  } catch (error) {
    console.error('Erro ao deletar imagem:', error);
  }
}
