import fs from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(
  fileURLToPath(new URL('../', import.meta.url)),
);

export function executable(file) {
  try {
    fs.accessSync(file, fs.constants.X_OK);
    return fs.statSync(file).isFile();
  } catch {
    return false;
  }
}

export function runtimePaths({
  platform = process.platform,
  arch = process.arch,
  env = process.env,
  home = homedir(),
} = {}) {
  const windows = platform === 'win32';
  const p = windows ? path.win32 : path.posix;
  // Windows environment names are case-insensitive. Never emit both Path and PATH.
  const source = windows
    ? Object.fromEntries(
        Object.entries(env).map(([k, v]) => [k.toUpperCase(), v]),
      )
    : env;
  const local = source.LOCALAPPDATA || p.join(home, 'AppData', 'Local');
  const base = windows ? local : p.join(home, 'Library/Application Support');
  const target = source.VIDEO_STUDIO_HOME || p.join(base, 'Video Studio', 'v1');
  const absolute = (file) =>
    windows ? /^[a-z]:[\\/]/i.test(file) : p.isAbsolute(file);
  const runtime = p.resolve(target);
  if (
    !absolute(target) ||
    runtime === p.parse(runtime).root ||
    (windows &&
      target
        .slice(3)
        .split(/[\\/]/)
        .some((part) =>
          /[<>:"|?*]|[. ]$|^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(
            part,
          ),
        ))
  )
    throw new Error(
      'VIDEO_STUDIO_HOME must be an absolute private local directory: ' +
        target,
    );

  const python = p.join(
    runtime,
    windows ? '.venv/Scripts/python.exe' : '.venv/bin/python',
  );
  const bins = (source.PATH || '')
    .split(p.delimiter)
    .map((dir) => (windows ? dir.replace(/^"(.*)"$/, '$1') : dir))
    .filter(
      (dir) =>
        absolute(dir) &&
        p.relative(process.cwd(), dir) !== '' &&
        !dir.split(p.sep).includes('node_modules'),
    );
  if (platform === 'darwin' && arch === 'arm64')
    for (const name of ['ffmpeg', 'ffprobe'])
      bins.push(
        p.join(runtime, 'node_modules', '@' + name + '-installer/darwin-arm64'),
      );

  const keys = [
    'HOME',
    'USER',
    'LOGNAME',
    'SHELL',
    'LANG',
    'LC_ALL',
    'TMPDIR',
    'TERM',
  ];
  if (windows)
    keys.push(
      'SystemRoot',
      'WINDIR',
      'ComSpec',
      'PATHEXT',
      'SystemDrive',
      'USERPROFILE',
      'USERNAME',
      'HOMEDRIVE',
      'HOMEPATH',
      'LOCALAPPDATA',
      'APPDATA',
      'ProgramData',
      'ProgramFiles',
      'ProgramFiles(x86)',
      'ProgramW6432',
      'TEMP',
      'TMP',
      'PROCESSOR_ARCHITECTURE',
      'NUMBER_OF_PROCESSORS',
    );
  const clean = {};
  for (const key of keys) {
    const value = source[windows ? key.toUpperCase() : key];
    if (value) clean[key] = value;
  }
  Object.assign(clean, {
    PATH: bins.join(p.delimiter),
    DO_NOT_TRACK: '1',
    ORT_DISABLE_TELEMETRY: '1',
    HYPERFRAMES_NO_TELEMETRY: '1',
    HYPERFRAMES_NO_UPDATE_CHECK: '1',
    HYPERFRAMES_NO_OPTIONAL_INSTALL: '1',
    HYPERFRAMES_NO_AUTO_INSTALL: '1',
    HYPERFRAMES_NO_WARM_CHECK: '1',
    HYPERFRAMES_NO_CAPTURE_DOTENV: '1',
    HYPERFRAMES_NO_PREVIEW_DISCOVERY: '1',
    HYPERFRAMES_CACHE_DIR: p.join(runtime, 'cache'),
    HYPERFRAMES_CONFIG_DIR: p.join(runtime, 'settings'),
    HYPERFRAMES_PYTHON: python,
  });
  if (windows) clean.PYTHONUTF8 = '1';
  return {
    p,
    windows,
    runtime,
    python,
    clean,
    bins,
    local,
    browserOverride: source.VIDEO_STUDIO_BROWSER,
    blenderOverride: source.VIDEO_STUDIO_BLENDER,
  };
}

export function onPath({ p, windows, bins }, name, usable = executable) {
  const file = windows ? name + '.exe' : name;
  return bins.map((dir) => p.join(dir, file)).find(usable);
}

function subfolders(dir) {
  try {
    return fs.readdirSync(dir);
  } catch {
    return [];
  }
}

export function discoverTools(paths, usable = executable, list = subfolders) {
  const { p, windows, clean, local, browserOverride, blenderOverride } = paths;
  const find = (name) => onPath(paths, name, usable);
  const programs = [
    ...new Set(
      [
        clean.ProgramW6432,
        clean.ProgramFiles,
        clean['ProgramFiles(x86)'],
      ].filter(Boolean),
    ),
  ];
  function chrome() {
    if (!windows)
      return '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
    return (
      [...programs, local]
        .map((dir) => p.join(dir, 'Google/Chrome/Application/chrome.exe'))
        .find(usable) || find('chrome')
    );
  }
  function blender() {
    if (!windows) return '/Applications/Blender.app/Contents/MacOS/Blender';
    return (
      find('blender') ||
      [...programs, p.join(local, 'Programs')]
        .map((dir) => p.join(dir, 'Blender Foundation'))
        .flatMap((dir) =>
          list(dir)
            .filter((name) => /^Blender \d+(\.\d+)*$/i.test(name))
            .sort((a, b) => b.localeCompare(a, 'en', { numeric: true }))
            .map((name) => p.join(dir, name, 'blender.exe')),
        )
        .find(usable)
    );
  }
  return {
    browser: browserOverride || chrome(),
    blender: blenderOverride || blender(),
    ffmpeg: find('ffmpeg'),
    ffprobe: find('ffprobe'),
  };
}
