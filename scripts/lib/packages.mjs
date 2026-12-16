import crypto from 'node:crypto';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { ensureDir, exists } from './files.mjs';

const DEFAULT_TIMEOUT_MS = 120_000;
const USER_AGENT = 'n8n-zh-build/0.1';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithRetry(url, options = {}, retries = 3) {
  let lastError;
  for (let attempt = 1; attempt <= retries; attempt += 1) {
    try {
      const response = await fetch(url, {
        ...options,
        signal: AbortSignal.timeout(Number(process.env.PACKAGE_FETCH_TIMEOUT_MS || DEFAULT_TIMEOUT_MS)),
        headers: {
          'user-agent': USER_AGENT,
          ...(options.headers ?? {}),
        },
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} ${response.statusText}`);
      }
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < retries) await sleep(attempt * 1000);
    }
  }
  throw new Error(`请求失败 ${url}: ${lastError?.message ?? lastError}`);
}

export function registryBase(registry = process.env.NPM_REGISTRY || 'https://registry.npmjs.org') {
  return registry.replace(/\/+$/, '');
}

export function packageMetadataUrl(name, version, registry) {
  const base = registryBase(registry);
  return `${base}/${encodeURIComponent(name)}/${encodeURIComponent(version)}`;
}

export async function fetchPackageMetadata(name, version, registry) {
  const url = packageMetadataUrl(name, version, registry);
  const response = await fetchWithRetry(url, { headers: { accept: 'application/json' } });
  const metadata = await response.json();
  if (!metadata?.dist?.tarball || !metadata?.dist?.integrity) {
    throw new Error(`包 ${name}@${version} 缺少 dist.tarball 或 dist.integrity`);
  }
  return metadata;
}

function verifyIntegrity(filePath, integrity) {
  const [algorithm, expected] = String(integrity).split('-');
  if (!algorithm || !expected || !['sha512', 'sha1'].includes(algorithm)) {
    throw new Error(`不支持的完整性算法: ${integrity}`);
  }
  const hash = crypto.createHash(algorithm);
  hash.update(fs.readFileSync(filePath));
  const actual = hash.digest('base64');
  if (actual !== expected) {
    throw new Error(`完整性校验失败: ${filePath}`);
  }
}

export function packageCacheName(name, version) {
  return `${name.replace(/^@/, '').replace(/[\\/]/g, '-')}-${version}.tgz`;
}

export async function ensurePackageTarball({ name, version, cacheDir, registry }) {
  ensureDir(cacheDir);
  const metadata = await fetchPackageMetadata(name, version, registry);
  const filePath = path.join(cacheDir, packageCacheName(name, version));
  if (exists(filePath)) {
    try {
      verifyIntegrity(filePath, metadata.dist.integrity);
      return { filePath, metadata };
    } catch {
      fs.rmSync(filePath, { force: true });
    }
  }
  const tarballUrl = metadata.dist.tarball.replace(/^http:\/\//, 'https://');
  const response = await fetchWithRetry(tarballUrl, {}, 4);
  const buffer = Buffer.from(await response.arrayBuffer());
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, buffer);
  try {
    verifyIntegrity(tmp, metadata.dist.integrity);
  } catch (error) {
    fs.rmSync(tmp, { force: true });
    throw error;
  }
  fs.renameSync(tmp, filePath);
  return { filePath, metadata };
}

export function listTarEntries(tgz) {
  const result = spawnSync('tar', ['-tzf', tgz], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (result.status !== 0) {
    throw new Error(`读取压缩包失败: ${result.stderr || result.error?.message}`);
  }
  return result.stdout.split(/\r?\n/).filter(Boolean);
}

export function extractPackageFiles(tgz, destDir, paths) {
  ensureDir(destDir);
  const args = ['-xzf', tgz, '-C', destDir, '--no-same-owner', ...paths];
  const result = spawnSync('tar', args, { encoding: 'utf8', timeout: 120_000 });
  if (result.status !== 0) {
    throw new Error(`解压失败: ${result.stderr || result.error?.message}`);
  }
}

export function extractPackageByPattern(tgz, destDir, predicate, prefix = 'package/') {
  const entries = listTarEntries(tgz).filter((entry) => entry.startsWith(prefix) && predicate(entry));
  if (entries.length === 0) throw new Error(`压缩包中未找到匹配文件: ${tgz}`);
  extractPackageFiles(tgz, destDir, entries);
  return entries;
}
