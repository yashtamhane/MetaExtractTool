import ExifReader from 'exifreader';
import { readFile } from 'fs/promises';

function parseGPS(tags) {
  try {
    const lat = tags['GPSLatitude'];
    const lon = tags['GPSLongitude'];
    if (lat && lon) {
      let latitude = parseFloat(lat.description);
      let longitude = parseFloat(lon.description);

      const latRef = tags['GPSLatitudeRef']?.description || tags['GPSLatitudeRef']?.value;
      const lonRef = tags['GPSLongitudeRef']?.description || tags['GPSLongitudeRef']?.value;
      if (latRef === 'S' || latRef === 'South latitude') latitude = -Math.abs(latitude);
      if (lonRef === 'W' || lonRef === 'West longitude') longitude = -Math.abs(longitude);

      if (!isNaN(latitude) && !isNaN(longitude)) {
        return { latitude, longitude };
      }
    }
  } catch {
  }
  return null;
}

function getTagValue(tags, key) {
  const tag = tags[key];
  if (!tag) return null;
  return tag.description || tag.value?.toString() || null;
}

function isNonPrivacyTag(key) {
  const k = key.toLowerCase();
  if (k.startsWith('icc') || k.includes('profile') || k.includes('cmm')
    || k.includes('color space') || k.includes('connection space')
    || k.includes('rendering intent') || k.includes('primary platform')
    || k.includes('device manufacturer') || k.includes('device class')
    || k.includes('icc signature')) return true;
  if (k.startsWith('jfif') || k.includes('thumbnail width') || k.includes('thumbnail height')
    || k.includes('thumbnail length')) return true;
  if (k === 'image width' || k === 'image height' || k === 'image size'
    || k === 'bits per sample' || k === 'color components' || k === 'subsampling'
    || k === 'ycbcr sub sampling' || k === 'coding process'
    || k === 'compression' || k === 'photometricinterpretation'
    || k === 'samplesperpixel' || k === 'planarconfiguration') return true;
  if (k === 'resolution unit' || k === 'resolutionunit'
    || k === 'xresolution' || k === 'yresolution') return true;
  if (k === 'bit depth' || k === 'color type' || k === 'interlace' || k === 'filter') return true;
  if (k === 'file type') return true;
  return false;
}

function calculateRiskScore({ gps, serialNumber, lensModel, dateTime }) {
  let score = 0;
  if (gps) score += 50;
  if (serialNumber) score += 20;
  if (lensModel) score += 20;
  if (dateTime) score += 10;
  const level = score >= 50 ? 'high' : score >= 20 ? 'medium' : 'low';
  return { score: Math.min(score, 100), level };
}

export async function analyzeFile(filePath) {
  const buffer = await readFile(filePath);
  let tags = {};

  try {
    tags = ExifReader.load(buffer, { expanded: false });
  } catch {
  }

  const gps = parseGPS(tags);
  const cameraModel = getTagValue(tags, 'Model');
  const software = getTagValue(tags, 'Software');
  const dateTime = getTagValue(tags, 'DateTimeOriginal') || getTagValue(tags, 'DateTime');
  const serialNumber = getTagValue(tags, 'SerialNumber') || getTagValue(tags, 'BodySerialNumber');
  const lensModel = getTagValue(tags, 'LensModel');
  const make = getTagValue(tags, 'Make');

  const displayTags = {};
  for (const [key, value] of Object.entries(tags)) {
    if (value && typeof value === 'object' && 'description' in value && !isNonPrivacyTag(key)) {
      displayTags[key] = value.description;
    }
  }

  const { score, level } = calculateRiskScore({ gps, serialNumber, lensModel, dateTime });

  return {
    filePath,
    tags: displayTags,
    tagCount: Object.keys(displayTags).length,
    gps,
    make,
    cameraModel,
    software,
    dateTime,
    serialNumber,
    lensModel,
    riskScore: score,
    riskLevel: level,
  };
}
