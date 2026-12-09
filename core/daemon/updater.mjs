/**
 * core/daemon/updater.mjs — GitHub Release Update Checker & SHA-256 Verified Self-Updater
 * Zero external archive/git dependencies: downloads verified files over HTTPS,
 * verifies every core/ file against manifest.json SHA-256 checksums, creates a rollback
 * backup in backups/ and core.prev/, and preserves user/ completely untouched.
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { ROOT_DIR } from './paths.mjs';

export const UPDATE_REPO = Object.freeze({
  owner: 'ugcfymm',
  name: 'antigravity-zh-cn',
  releaseApiUrl: 'https://api.github.com/repos/ugcfymm/antigravity-zh-cn/releases/latest',
  repoUrl: 'https://github.com/ugcfymm/antigravity-zh-cn'
});

const SAFE_REL_PATH_RE = /^[a-zA-Z0-9][a-zA-Z0-9._/-]{0,180}$/;
const RELEASE_TAG = /^v(\d+\.\d+\.\d+)$/;

export function buildRawGitHubUrl(relPath, ref) {
  const cleanRef = String(ref || '').trim();
  const cleanPath = String(relPath || '').replace(/^\/+/, '');
  return `https://raw.githubusercontent.com/${UPDATE_REPO.owner}/${UPDATE_REPO.name}/${encodeURIComponent(cleanRef)}/${cleanPath}`;
}

export function isSafeManifestRelPath(relPath) {
  const s = String(relPath || '').trim();
  if (!s || s.startsWith('/') || s.includes('..') || s.includes('\\')) return false;
  return SAFE_REL_PATH_RE.test(s);
}

export function parseSemver(raw) {
  const m = String(raw || '')
    .trim()
    .replace(/^v/i, '')
    .match(/^(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function compareSemver(a, b) {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return 0;
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] !== pb[i]) return pa[i] > pb[i] ? 1 : -1;
  }
  return 0;
}

export function readInstalledManifest(targetDir = ROOT_DIR) {
  const manifestPath = path.join(targetDir, 'core', 'manifest.json');
  const pkgPath = path.join(targetDir, 'package.json');
  let manifest = null;
  let version = '0.0.0';
  try {
    if (fs.existsSync(manifestPath)) {
      manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
      if (manifest && typeof manifest.version === 'string') version = manifest.version;
    }
  } catch {}
  try {
    if (version === '0.0.0' && fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      if (pkg && typeof pkg.version === 'string') version = pkg.version;
    }
  } catch {}
  return { version, manifest };
}

export function diffManifestFiles(localManifest, remoteManifest) {
  const localFiles = (localManifest && localManifest.files && typeof localManifest.files === 'object')
    ? localManifest.files
    : {};
  const remoteFiles = (remoteManifest && remoteManifest.files && typeof remoteManifest.files === 'object')
    ? remoteManifest.files
    : {};

  // Detect minimal/sparse install by checking if major optional groups are absent locally
  const localKeys = Object.keys(localFiles);
  const isSparseLocal =
    localKeys.length > 0 &&
    (!localFiles['styles/10-light-codex.css'] ||
      !localFiles['i18n.json'] ||
      !localFiles['runtime/50-telemetry-ui.js']);

  const changed = [];
  const added = [];
  for (const [rel, meta] of Object.entries(remoteFiles)) {
    if (!isSafeManifestRelPath(rel) || !meta || typeof meta.sha256 !== 'string') continue;
    if (Object.prototype.hasOwnProperty.call(localFiles, rel)) {
      if (localFiles[rel]?.sha256 !== meta.sha256) {
        changed.push(rel);
      }
    } else if (!isSparseLocal) {
      added.push(rel);
    }
  }
  return { changed, added, isSparseLocal, totalDiff: changed.length + added.length };
}

async function defaultFetchJson(url, { timeoutMs = 10000, headers = {} } = {}) {
  const res = await fetch(url, {
    headers: Object.assign({ 'User-Agent': 'antigravity-codex-theme-updater' }, headers),
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return await res.json();
}

async function defaultFetchBuffer(url, { timeoutMs = 15000 } = {}) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'antigravity-codex-theme-updater' },
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

export async function checkForUpdates({
  targetDir = ROOT_DIR,
  fetchJson = defaultFetchJson
} = {}) {
  const installed = readInstalledManifest(targetDir);
  const result = {
    currentVersion: installed.version,
    latestVersion: '',
    updateAvailable: false,
    canSyncMain: false,
    changedCount: 0,
    targetRef: '',
    releaseUrl: `${UPDATE_REPO.repoUrl}/releases`,
    checkedAt: Date.now(),
    error: ''
  };

  try {
    const release = await fetchJson(UPDATE_REPO.releaseApiUrl, {
      timeoutMs: 8000,
      headers: { Accept: 'application/vnd.github+json' }
    });
    const match = RELEASE_TAG.exec(release?.tag_name);
    if (!match || release.draft || release.prerelease) throw new Error('No stable release version found');
    const [, version] = match;
    result.latestVersion = version;
    result.targetRef = match[0];
    result.releaseUrl = `${UPDATE_REPO.repoUrl}/releases/tag/${match[0]}`;

    const comparison = compareSemver(version, installed.version);
    if (comparison <= 0) {
      return { ...result, ok: true, status: comparison === 0 ? 'up_to_date' : 'ahead' };
    }

    const manifest = await fetchJson(buildRawGitHubUrl('core/manifest.json', match[0]), { timeoutMs: 9000 });
    if (manifest?.version !== version || !manifest.files || !Object.keys(manifest.files).length) {
      throw new Error('Release tag and update manifest do not match');
    }
    return {
      ...result,
      ok: true,
      status: 'update_available',
      updateAvailable: true,
      changedCount: diffManifestFiles(installed.manifest, manifest).totalDiff
    };
  } catch (error) {
    return { ...result, ok: false, status: 'error', error: error.message };
  }
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const item of fs.readdirSync(src)) {
    const s = path.join(src, item);
    const d = path.join(dest, item);
    const st = fs.statSync(s);
    if (st.isDirectory()) {
      copyDirRecursive(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function verifyBufferSha256(buf, expectedSha256) {
  const actual = crypto.createHash('sha256').update(buf).digest('hex');
  if (actual === expectedSha256) return { ok: true, buf };
  // Handle CRLF -> LF line-ending normalization gracefully for text files
  try {
    const txt = buf.toString('utf8');
    if (txt.includes('\r\n')) {
      const lfBuf = Buffer.from(txt.replace(/\r\n/g, '\n'), 'utf8');
      const lfHash = crypto.createHash('sha256').update(lfBuf).digest('hex');
      if (lfHash === expectedSha256) return { ok: true, buf: lfBuf };
    }
  } catch {}
  return { ok: false, actual };
}

async function runPool(items, concurrency, workerFn) {
  let idx = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (idx < items.length) {
      const cur = items[idx];
      idx += 1;
      await workerFn(cur);
    }
  });
  const results = await Promise.allSettled(runners);
  const failure = results.find(result => result.status === 'rejected');
  if (failure) throw failure.reason;
}

export async function applyPluginUpdate({
  targetDir = ROOT_DIR,
  ref,
  fetchJson = defaultFetchJson,
  fetchBuffer = defaultFetchBuffer,
  scheduleRestart = true
} = {}) {
  const version = RELEASE_TAG.exec(ref)?.[1];
  const installed = readInstalledManifest(targetDir);
  const targetCore = path.join(targetDir, 'core');
  const backupsDir = path.join(targetDir, 'backups');
  const targetPrev = path.join(targetDir, 'core.prev');
  const stageDir = fs.mkdtempSync(path.join(targetDir, '.update-stage-'));

  try {
    if (!version || compareSemver(version, installed.version) <= 0) throw new Error('Expected a newer stable release tag');
    const remoteManifest = await fetchJson(buildRawGitHubUrl('core/manifest.json', ref), { timeoutMs: 12000 });
    if (remoteManifest?.version !== version || !remoteManifest.files || typeof remoteManifest.files !== 'object') {
      throw new Error('Invalid remote core/manifest.json');
    }

    for (const file of Object.keys(installed.manifest?.files || {}).filter(file =>
      ['daemon.mjs', 'shared.mjs', 'daemon/paths.mjs', 'daemon/updater.mjs', 'daemon/cdp-bridge.mjs', 'runtime/60-i18n-engine.js', 'i18n.json'].includes(file)
    )) {
      if (!Object.hasOwn(remoteManifest.files, file)) throw new Error(`Missing required update file: ${file}`);
    }
    const entries = Object.entries(remoteManifest.files);
    if (entries.length === 0) {
      throw new Error('Remote manifest contains no files');
    }

    const localFiles = installed.manifest?.files || {};
    const isSparseLocal =
      Object.keys(localFiles).length > 0 &&
      (!localFiles['styles/10-light-codex.css'] ||
        !localFiles['i18n.json'] ||
        !localFiles['runtime/50-telemetry-ui.js']);

    // For sparse/minimal installs, only sync files present locally plus core base files
    const selectedEntries = entries.filter(([rel]) => {
      if (!isSafeManifestRelPath(rel)) {
        throw new Error(`Unsafe manifest path: ${rel}`);
      }
      if (!isSparseLocal) return true;
      return (
        Object.prototype.hasOwnProperty.call(localFiles, rel) ||
        rel === 'daemon.mjs' ||
        rel === 'shared.mjs' ||
        rel.startsWith('installer/') ||
        rel === 'daemon/paths.mjs' ||
        rel === 'daemon/cdp-bridge.mjs' ||
        rel === 'daemon/cdp-relaunch.mjs' ||
        rel === 'daemon/updater.mjs' ||
        rel === 'styles/45-settings-ui.css' ||
        rel === 'runtime/00-head.js' ||
        rel === 'runtime/75-settings-ui.js' ||
        rel === 'runtime/90-tail.js'
      );
    });

    const stageCore = path.join(stageDir, 'core');
    fs.mkdirSync(stageCore, { recursive: true });

    const verifiedManifestFiles = {};
    await runPool(selectedEntries, 6, async ([rel, meta]) => {
      if (!meta || !/^[0-9a-f]{64}$/.test(meta.sha256) || !Number.isSafeInteger(meta.bytes) || meta.bytes < 0) {
        throw new Error(`Missing sha256 metadata for core/${rel}`);
      }
      const rawBuf = await fetchBuffer(buildRawGitHubUrl(`core/${rel}`, ref), { timeoutMs: 15000 });
      const check = verifyBufferSha256(rawBuf, meta.sha256);
      if (!check.ok || check.buf.length !== meta.bytes) {
        throw new Error(`SHA-256 mismatch for core/${rel}`);
      }
      const dstPath = path.join(stageCore, rel);
      fs.mkdirSync(path.dirname(dstPath), { recursive: true });
      fs.writeFileSync(dstPath, check.buf);
      verifiedManifestFiles[rel] = { sha256: meta.sha256, bytes: check.buf.length };
    });

    const finalManifest = Object.assign({}, remoteManifest, { files: verifiedManifestFiles });
    fs.writeFileSync(path.join(stageCore, 'manifest.json'), JSON.stringify(finalManifest, null, 2) + '\n', 'utf8');

    let backupDir = null;
    if (fs.existsSync(targetCore)) {
      const stamp = path.basename(stageDir);
      backupDir = path.join(backupsDir, stamp);
      copyDirRecursive(targetCore, backupDir);
      fs.rmSync(targetPrev, { recursive: true, force: true });
      copyDirRecursive(targetCore, targetPrev);
    }

    const previousCore = path.join(stageDir, 'previous');
    const hadCore = fs.existsSync(targetCore);
    if (hadCore) fs.renameSync(targetCore, previousCore);
    try {
      fs.renameSync(stageCore, targetCore);
    } catch (error) {
      if (hadCore) fs.renameSync(previousCore, targetCore);
      throw error;
    }

    const localPkgPath = path.join(targetDir, 'package.json');
    try {
      const localPkg = JSON.parse(fs.readFileSync(localPkgPath, 'utf8'));
      localPkg.version = version;
      const stagePkg = path.join(stageDir, 'package.json');
      fs.writeFileSync(stagePkg, JSON.stringify(localPkg, null, 2) + '\n');
      fs.renameSync(stagePkg, localPkgPath);
    } catch {
      // The verified core manifest remains the installed version authority.
    }
    try { fs.rmSync(stageDir, { recursive: true, force: true }); } catch {}

    if (scheduleRestart) {
      const installScript = path.join(targetDir, 'install.mjs');
      if (fs.existsSync(installScript)) {
        setTimeout(() => {
          let logFd = null;
          try {
            try {
              logFd = fs.openSync(path.join(targetDir, 'last-update.log'), 'w');
            } catch {
              logFd = null;
            }
            const child = spawn(
              process.execPath,
              ['--disable-warning=ExperimentalWarning', installScript, 'install', '--target-dir', targetDir, '--from-updater'],
              {
                detached: true,
                stdio: logFd !== null ? ['ignore', logFd, logFd] : 'ignore',
                windowsHide: true,
                env: Object.assign({}, process.env, { AG_FROM_DAEMON_UPDATER: '1' })
              }
            );
            child.unref();
          } catch {} finally {
            if (logFd !== null) {
              try {
                fs.closeSync(logFd);
              } catch {}
            }
          }
        }, 350);
      }
    }

    return {
      ok: true,
      applied: true,
      previousVersion: installed.version,
      version,
      filesUpdated: selectedEntries.length,
      backupDir,
      restarting: Boolean(scheduleRestart),
      error: ''
    };
  } catch (err) {
    try {
      if (fs.existsSync(stageDir)) fs.rmSync(stageDir, { recursive: true, force: true });
    } catch {}
    return {
      ok: false,
      applied: false,
      previousVersion: installed.version,
      version: installed.version,
      filesUpdated: 0,
      backupDir: null,
      restarting: false,
      error: err?.message || String(err || 'Update failed')
    };
  }
}
