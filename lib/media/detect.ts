import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface FFmpegCapabilities {
  available: boolean;
  ffprobeAvailable: boolean;
  version?: string;
  binaryPath?: string;
  probePath?: string;
}

let cachedCapabilities: FFmpegCapabilities | null = null;

/**
 * Detects whether ffmpeg and ffprobe binaries are available in the runtime environment.
 * In local server and custom container environments, binaries may exist.
 * In standard Vercel serverless environments, binaries are typically absent,
 * triggering a documented, graceful fallback to standard metadata.
 */
export async function detectFFmpegCapabilities(): Promise<FFmpegCapabilities> {
  if (cachedCapabilities !== null) {
    return cachedCapabilities;
  }

  let ffmpegAvailable = false;
  let ffprobeAvailable = false;
  let version = "";
  let binaryPath = "";
  let probePath = "";

  try {
    const { stdout } = await execFileAsync("ffmpeg", ["-version"]);
    ffmpegAvailable = true;
    binaryPath = "ffmpeg";
    const match = stdout.match(/ffmpeg version ([^\s]+)/);
    if (match) version = match[1];
  } catch {
    ffmpegAvailable = false;
  }

  try {
    await execFileAsync("ffprobe", ["-version"]);
    ffprobeAvailable = true;
    probePath = "ffprobe";
  } catch {
    ffprobeAvailable = false;
  }

  cachedCapabilities = {
    available: ffmpegAvailable,
    ffprobeAvailable,
    version: version || undefined,
    binaryPath: binaryPath || undefined,
    probePath: probePath || undefined,
  };

  return cachedCapabilities;
}
