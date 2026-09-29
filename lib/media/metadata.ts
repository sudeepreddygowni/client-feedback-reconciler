import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { detectFFmpegCapabilities } from "./detect";
import { MediaProbeMetadata } from "./types";

const execFileAsync = promisify(execFile);

/**
 * Probes media file metadata (duration, format, audio channels, sample rate)
 * using ffprobe if available on the system.
 * If ffprobe is unavailable, returns safe fallback metadata indicating FFmpeg is absent.
 */
export async function probeMediaFile(filePath: string): Promise<MediaProbeMetadata> {
  const capabilities = await detectFFmpegCapabilities();

  if (!capabilities.ffprobeAvailable) {
    return {
      ffmpegAvailable: false,
    };
  }

  try {
    const args = [
      "-v",
      "quiet",
      "-print_format",
      "json",
      "-show_format",
      "-show_streams",
      filePath,
    ];

    const { stdout } = await execFileAsync("ffprobe", args, { timeout: 4000 });
    const data = JSON.parse(stdout);

    const format = data.format || {};
    const audioStream = (data.streams || []).find(
      (s: any) => s.codec_type === "audio"
    );
    const videoStream = (data.streams || []).find(
      (s: any) => s.codec_type === "video"
    );

    return {
      ffmpegAvailable: true,
      durationSeconds: format.duration ? parseFloat(format.duration) : undefined,
      format: format.format_name,
      codec: audioStream?.codec_name || videoStream?.codec_name,
      channels: audioStream?.channels,
      sampleRate: audioStream?.sample_rate ? parseInt(audioStream.sample_rate, 10) : undefined,
      bitrate: format.bit_rate ? parseInt(format.bit_rate, 10) : undefined,
      width: videoStream?.width,
      height: videoStream?.height,
    };
  } catch (err) {
    console.warn("[media] ffprobe failed to inspect file:", err);
    return {
      ffmpegAvailable: true,
    };
  }
}
