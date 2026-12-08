import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { getS3Config } from './s3';

const execFileAsync = promisify(execFile);

const VIDEO_CACHE_DIR = path.join(os.tmpdir(), 'rudhvi_video_cache');
const inFlightRemux = new Map<string, Promise<string>>();

export interface VideoProbeInfo {
  durationSeconds: number;
  formatName: string;
  videoCodec: string;
  pixFmt: string;
  audioCodec: string;
  audioChannels: number;
  hasAudio: boolean;
}

export async function probeVideoFile(filePath: string): Promise<VideoProbeInfo> {
  try {
    const { stdout } = await execFileAsync(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration,format_name:stream=codec_name,codec_type,pix_fmt,channels',
        '-of',
        'json',
        filePath,
      ],
      { timeout: 15000 }
    );
    const parsed = JSON.parse(stdout || '{}');
    const streams: any[] = Array.isArray(parsed.streams) ? parsed.streams : [];
    const videoStream = streams.find((s) => s.codec_type === 'video');
    const audioStream = streams.find((s) => s.codec_type === 'audio');
    const durationRaw = Number(parsed.format?.duration || videoStream?.duration || 0);

    return {
      durationSeconds: Number.isFinite(durationRaw) && durationRaw > 0 ? durationRaw : 0,
      formatName: String(parsed.format?.format_name || '').toLowerCase(),
      videoCodec: String(videoStream?.codec_name || '').toLowerCase(),
      pixFmt: String(videoStream?.pix_fmt || '').toLowerCase(),
      audioCodec: String(audioStream?.codec_name || '').toLowerCase(),
      audioChannels: Number(audioStream?.channels || 0),
      hasAudio: Boolean(audioStream),
    };
  } catch {
    return {
      durationSeconds: 0,
      formatName: '',
      videoCodec: '',
      pixFmt: '',
      audioCodec: '',
      audioChannels: 0,
      hasAudio: false,
    };
  }
}

async function transcodeOrRemuxToFaststartMp4(
  inputPath: string,
  outputPath: string
): Promise<VideoProbeInfo> {
  const probe = await probeVideoFile(inputPath);
  const canStreamCopy =
    (probe.formatName.includes('mp4') || probe.formatName.includes('mov')) &&
    probe.videoCodec === 'h264' &&
    probe.pixFmt === 'yuv420p' &&
    (!probe.hasAudio || (probe.audioCodec === 'aac' && probe.audioChannels > 0 && probe.audioChannels <= 2)) &&
    probe.durationSeconds > 0;

  if (canStreamCopy) {
    try {
      await execFileAsync(
        'ffmpeg',
        ['-y', '-i', inputPath, '-c', 'copy', '-movflags', '+faststart', outputPath],
        { timeout: 60000 }
      );
      const outProbe = await probeVideoFile(outputPath);
      if (outProbe.durationSeconds > 0) {
        return outProbe;
      }
    } catch {
      // Fall back to full re-encode if stream copy fails
    }
  }

  await execFileAsync(
    'ffmpeg',
    [
      '-y',
      '-i',
      inputPath,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-pix_fmt',
      'yuv420p',
      '-c:a',
      'aac',
      '-b:a',
      '128k',
      '-ac',
      '2',
      '-ar',
      '48000',
      '-movflags',
      '+faststart',
      outputPath,
    ],
    { timeout: 120000 }
  );

  return probeVideoFile(outputPath);
}

/**
 * Normalizes an uploaded video buffer into a seekable faststart H.264/AAC MP4
 * so ExoPlayer / AVPlayer always read exact duration and support timeline seeking.
 */
export async function normalizeVideoBufferForStreaming(params: {
  buffer: Buffer;
  originalName: string;
  mimeType: string;
}): Promise<{
  buffer: Buffer;
  originalName: string;
  mimeType: string;
  durationSeconds: number;
}> {
  const workDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'rudhvi-vid-up-'));
  const extMatch = (params.originalName || '').match(/\.[a-zA-Z0-9]+$/);
  const inputExt = extMatch ? extMatch[0] : '.mp4';
  const inputPath = path.join(workDir, `input${inputExt}`);
  const outputPath = path.join(workDir, 'normalized.mp4');

  try {
    await fs.promises.writeFile(inputPath, params.buffer);
    const outProbe = await transcodeOrRemuxToFaststartMp4(inputPath, outputPath);
    const outStat = await fs.promises.stat(outputPath);

    if (outStat.size > 0) {
      const normalizedBuffer = await fs.promises.readFile(outputPath);
      const baseName = (params.originalName || 'video').replace(/\.[a-zA-Z0-9]+$/, '');
      return {
        buffer: normalizedBuffer,
        originalName: `${baseName}.mp4`,
        mimeType: 'video/mp4',
        durationSeconds: outProbe.durationSeconds,
      };
    }
  } catch (err) {
    console.warn('Video normalization skipped, falling back to raw upload:', err);
  } finally {
    await fs.promises.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }

  return {
    buffer: params.buffer,
    originalName: params.originalName,
    mimeType: params.mimeType,
    durationSeconds: 0,
  };
}

export function isAllowedVideoStreamUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    const s3Cfg = getS3Config();
    let s3Host = '';
    try {
      s3Host = new URL(s3Cfg.baseUrl).hostname.toLowerCase();
    } catch {
      s3Host = '';
    }

    if (s3Host && host === s3Host) return true;
    if (host.endsWith('.amazonaws.com') && host.includes('s3')) return true;
    return false;
  } catch {
    return false;
  }
}

/**
 * Fetches an already-uploaded S3 video once, remuxes/normalizes it into a
 * seekable faststart MP4 in a local cache directory, and returns the cached path.
 */
export async function getOrCreateSeekableMp4FromUrl(sourceUrl: string): Promise<string> {
  if (!isAllowedVideoStreamUrl(sourceUrl)) {
    throw new Error('Video URL host is not permitted for streaming proxy');
  }

  await fs.promises.mkdir(VIDEO_CACHE_DIR, { recursive: true });
  const hash = crypto.createHash('sha256').update(sourceUrl).digest('hex');
  const cachedPath = path.join(VIDEO_CACHE_DIR, `${hash}.mp4`);

  try {
    const existing = await fs.promises.stat(cachedPath);
    if (existing.size > 1024) {
      return cachedPath;
    }
  } catch {
    // Not yet cached
  }

  const inflight = inFlightRemux.get(hash);
  if (inflight) {
    return inflight;
  }

  const job = (async () => {
    const workDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'rudhvi-vid-cache-'));
    const rawPath = path.join(workDir, 'raw_source');
    const tmpOutPath = path.join(VIDEO_CACHE_DIR, `${hash}.${Date.now()}.tmp.mp4`);

    try {
      const response = await fetch(sourceUrl);
      if (!response.ok) {
        throw new Error(`Failed to fetch source video (HTTP ${response.status})`);
      }
      const arrBuf = await response.arrayBuffer();
      await fs.promises.writeFile(rawPath, Buffer.from(arrBuf));

      await transcodeOrRemuxToFaststartMp4(rawPath, tmpOutPath);
      await fs.promises.rename(tmpOutPath, cachedPath);
      return cachedPath;
    } finally {
      inFlightRemux.delete(hash);
      await fs.promises.rm(tmpOutPath, { force: true }).catch(() => {});
      await fs.promises.rm(workDir, { recursive: true, force: true }).catch(() => {});
    }
  })();

  inFlightRemux.set(hash, job);
  return job;
}

