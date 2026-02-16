import sharp from 'sharp';
import { extname } from 'path';

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.tiff', '.tif', '.heic', '.heif', '.avif']);
const VIDEO_EXTS = new Set(['.mp4', '.mov', '.avi', '.mkv', '.webm']);

export function isImage(filePath) {
  return IMAGE_EXTS.has(extname(filePath).toLowerCase());
}

export function isVideo(filePath) {
  return VIDEO_EXTS.has(extname(filePath).toLowerCase());
}

export function isSupported(filePath) {
  return isImage(filePath) || isVideo(filePath);
}

export async function scrubImage(inputPath, outputPath) {
  const ext = extname(inputPath).toLowerCase();

  const image = sharp(inputPath);

  if (ext === '.jpg' || ext === '.jpeg') {
    await image.jpeg({ quality: 95 }).toFile(outputPath);
  } else if (ext === '.png') {
    await image.png().toFile(outputPath);
  } else if (ext === '.webp') {
    await image.webp({ quality: 95 }).toFile(outputPath);
  } else if (ext === '.tiff' || ext === '.tif') {
    await image.tiff().toFile(outputPath);
  } else if (ext === '.heic' || ext === '.heif') {
    await image.jpeg({ quality: 92 }).toFile(outputPath);
  } else if (ext === '.avif') {
    await image.avif({ quality: 80 }).toFile(outputPath);
  } else {
    await image.png().toFile(outputPath);
  }
}

export async function scrubVideo(inputPath, outputPath) {
  const { execFile } = await import('child_process');
  const { promisify } = await import('util');
  const execFileAsync = promisify(execFile);

  try {
    await execFileAsync('ffmpeg', [
      '-i', inputPath,
      '-map_metadata', '-1',
      '-c:v', 'copy',
      '-c:a', 'copy',
      '-y',
      outputPath,
    ]);
  } catch (err) {
    throw new Error(
      `ffmpeg failed. Make sure ffmpeg is installed (brew install ffmpeg / apt install ffmpeg).\n${err.message}`
    );
  }
}

export async function scrubFile(inputPath, outputPath) {
  if (isImage(inputPath)) {
    return scrubImage(inputPath, outputPath);
  }
  if (isVideo(inputPath)) {
    return scrubVideo(inputPath, outputPath);
  }
  throw new Error(`Unsupported file type: ${extname(inputPath)}`);
}
