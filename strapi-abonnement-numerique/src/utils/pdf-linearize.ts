import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const LINEARIZE_TIMEOUT_MS = 180_000;

function isLinearizedBuffer(buffer: Buffer): boolean {
  const sample = buffer.subarray(0, Math.min(8192, buffer.length)).toString('latin1');
  return sample.includes('/Linearized');
}

function isEnabled(): boolean {
  const raw = process.env.PDF_LINEARIZE_ON_UPLOAD;
  if (raw === 'false' || raw === '0') return false;
  return true;
}

async function runQpdf(inputPath: string, outputPath: string): Promise<void> {
  await execFileAsync(
    'qpdf',
    ['--linearize', '--deterministic-id', inputPath, outputPath],
    { timeout: LINEARIZE_TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024 },
  );
}

/** Linearise un PDF sur disque (remplace le fichier). Retourne true si modifié. */
export async function linearizePdfFileAtPath(filePath: string): Promise<boolean> {
  if (!isEnabled()) return false;

  const stat = await fs.stat(filePath);
  if (!stat.isFile() || stat.size < 128) return false;

  const head = Buffer.alloc(Math.min(8192, stat.size));
  const handle = await fs.open(filePath, 'r');
  try {
    await handle.read(head, 0, head.length, 0);
  } finally {
    await handle.close();
  }

  if (isLinearizedBuffer(head)) {
    return false;
  }

  const tmpOut = `${filePath}.linearizing`;
  try {
    await runQpdf(filePath, tmpOut);
    await fs.rename(tmpOut, filePath);
    return true;
  } catch (error) {
    await fs.unlink(tmpOut).catch(() => undefined);
    throw error;
  }
}

/** Linearise un buffer PDF. Retourne le buffer d'entrée si déjà linearisé ou en cas d'échec soft. */
export async function linearizePdfBuffer(input: Buffer): Promise<Buffer> {
  if (!isEnabled() || input.length < 128) return input;
  if (isLinearizedBuffer(input)) return input;

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ct-pdf-lin-'));
  const inPath = path.join(tmpDir, 'in.pdf');
  const outPath = path.join(tmpDir, 'out.pdf');

  try {
    await fs.writeFile(inPath, input);
    await runQpdf(inPath, outPath);
    return await fs.readFile(outPath);
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

export function isPdfLinearizationEnabled(): boolean {
  return isEnabled();
}

export async function isQpdfAvailable(): Promise<boolean> {
  try {
    await execFileAsync('qpdf', ['--version'], { timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}
