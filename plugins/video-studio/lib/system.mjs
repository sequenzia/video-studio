import * as fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { homedir } from 'node:os';
import { execFileSync } from 'node:child_process';

export const root = path.resolve(import.meta.dirname, '..');
export const R = path.resolve(
  process.env.VIDEO_STUDIO_HOME ||
    path.join(homedir(), 'Library/Application Support/Video Studio/v1'),
);
export const vendor = (p) => path.join(R, 'node_modules', p);
export const blender =
  process.env.VIDEO_STUDIO_BLENDER ||
  '/Applications/Blender.app/Contents/MacOS/Blender';
export const browser =
  process.env.VIDEO_STUDIO_BROWSER ||
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const clean = Object.fromEntries(
  [
    'HOME',
    'USER',
    'LOGNAME',
    'PATH',
    'SHELL',
    'LANG',
    'LC_ALL',
    'TMPDIR',
    'TERM',
  ]
    .filter((k) => process.env[k])
    .map((k) => [k, process.env[k]]),
);
clean.PATH += [
  vendor('@ffmpeg-installer/darwin-arm64'),
  vendor('@ffprobe-installer/darwin-arm64'),
]
  .map((p) => path.delimiter + p)
  .join('');
Object.assign(clean, {
  DO_NOT_TRACK: '1',
  ORT_DISABLE_TELEMETRY: '1',
  HYPERFRAMES_NO_TELEMETRY: '1',
  HYPERFRAMES_NO_UPDATE_CHECK: '1',
  HYPERFRAMES_NO_OPTIONAL_INSTALL: '1',
  HYPERFRAMES_NO_AUTO_INSTALL: '1',
  HYPERFRAMES_NO_WARM_CHECK: '1',
  HYPERFRAMES_NO_CAPTURE_DOTENV: '1',
  HYPERFRAMES_NO_PREVIEW_DISCOVERY: '1',
  HYPERFRAMES_CACHE_DIR: path.join(R, 'cache'),
  HYPERFRAMES_CONFIG_DIR: path.join(R, 'settings'),
  HYPERFRAMES_PYTHON: path.join(R, '.venv/bin/python'),
  HYPERFRAMES_BROWSER_PATH: browser,
});
export function fail(msg) {
  throw new Error(msg);
}
export function check(ok, msg) {
  if (!ok) fail(msg);
}
export function run(cmd, args, { capture = false, cwd, quiet = false } = {}) {
  return execFileSync(cmd, args, {
    cwd,
    env: clean,
    stdio: ['ignore', capture ? 'pipe' : 'inherit', quiet ? 'pipe' : 'inherit'],
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
}
export const read = (f) => fs.readFileSync(f, 'utf8');
export const json = (f) => JSON.parse(read(f));
export const hash = (data) =>
  createHash('sha256').update(JSON.stringify(data)).digest('hex');
export function digest(f) {
  const fd = fs.openSync(f, 'r'),
    h = createHash('sha256'),
    b = Buffer.alloc(1024 * 1024);
  try {
    let n;
    while ((n = fs.readSync(fd, b, 0, b.length, null)))
      h.update(b.subarray(0, n));
    return h.digest('hex');
  } finally {
    fs.closeSync(fd);
  }
}
export function write(f, data) {
  const tmp = f + '.' + randomUUID() + '.tmp';
  fs.writeFileSync(
    tmp,
    typeof data === 'string' || Buffer.isBuffer(data)
      ? data
      : JSON.stringify(data, null, 2) + '\n',
    { flag: 'wx' },
  );
  fs.renameSync(tmp, f);
}
export function dir(p) {
  let d = '.';
  for (const part of p.split('/')) {
    check(
      /^[a-zA-Z0-9_.-]+$/.test(part) && part !== '..',
      'Invalid output folder',
    );
    d = path.join(d, part);
    if (!fs.existsSync(d)) fs.mkdirSync(d);
    check(fs.lstatSync(d).isDirectory(), 'Expected a real directory at ' + d);
  }
  return p;
}
export function local(file) {
  check(
    typeof file === 'string' &&
      /^assets\/[\w. /-]+$/.test(file) &&
      !file.split('/').includes('..'),
    'Media must be a relative path under assets/',
  );
  const real = fs.realpathSync(file);
  check(
    real.startsWith(path.resolve('assets') + path.sep) &&
      fs.statSync(real).isFile(),
    'Invalid asset ' + file,
  );
  return file;
}
export function hf(args, cwd = '.', capture = false) {
  const entry = vendor('hyperframes/bin/hyperframes.mjs');
  check(
    fs.existsSync(entry),
    'Missing runtime. Run bin/setup.sh from Video Studio.',
  );
  check(
    !fs.existsSync(path.join(cwd, '.env')),
    'Remove the .env from the video folder before running HyperFrames.',
  );
  return run(process.execPath, [entry, ...args], { capture, cwd });
}
export function probe(file) {
  return JSON.parse(
    run(
      'ffprobe',
      [
        '-v',
        'error',
        '-show_entries',
        'format=duration:stream=codec_type,codec_name,width,height,sample_rate,duration,nb_frames,avg_frame_rate',
        '-of',
        'json',
        path.resolve(file),
      ],
      { capture: true },
    ),
  );
}
export function length(file, type = 'audio') {
  const info = probe(file);
  const s = info.streams.find((t) => t.codec_type === type);
  const n = Number(s?.duration ?? info.format.duration);
  check(s && n > 0 && Number.isFinite(n), 'Expected ' + type + ' in ' + file);
  return n;
}
export function encode(...args) {
  return run('ffmpeg', ['-hide_banner', '-nostdin', '-v', 'error', ...args]);
}
export function doctor() {
  console.log('Video Studio ' + json(path.join(root, 'plugin.json')).version + '   ' + R);
  check(
    fs.existsSync(vendor('hyperframes/bin/hyperframes.mjs')) && fs.existsSync(clean.HYPERFRAMES_PYTHON),
    'First run: set up the local runtime with bash "' + path.join(root, 'bin/setup.sh') + '"',
  );
  for (const cmd of ['ffmpeg', 'ffprobe'])
    console.log(run(cmd, ['-version'], { capture: true }).split('\n')[0]);
  fs.accessSync(browser, fs.constants.X_OK);
  console.log('Chrome   ' + browser);
  run(clean.HYPERFRAMES_PYTHON, ['-c', 'import kokoro_onnx, soundfile']);
  console.log('HyperFrames ' + hf(['--version'], R, true).trim());
  const tel = JSON.parse(hf(['telemetry', 'status', '--json'], R, true));
  check(tel.enabled === false, 'Unexpected telemetry state');
  console.log(
    'Kokoro ready   HyperFrames telemetry off   ONNX telemetry opt-out set',
  );
  console.log(
    fs.existsSync(blender)
      ? run(blender, ['--version'], { capture: true, quiet: true }).split(
          '\n',
        )[0]
      : 'Blender optional, unavailable',
  );
}
export function guardGenerated() {
  if (fs.existsSync('video/index.html')) {
    check(
      fs.existsSync('.studio/build.json') &&
        digest('video/index.html') === json('.studio/build.json').html,
      'Generated video/index.html changed. Preserve edits in design.html.in before moving the generated file aside.',
    );
  }
}
export function folders() {
  for (const d of [
    'assets',
    'video/media',
    '.studio/audio',
    '.studio/shots',
    'renders',
    'review',
  ])
    dir(d);
  check(
    !fs.existsSync('video/.env'),
    'The served composition cannot contain .env',
  );
}
export async function lock(fn) {
  const f = '.studio/busy.lock';
  let fd;
  try {
    fd = fs.openSync(f, 'wx');
  } catch {
    fail(
      'Another job holds .studio/busy.lock. Check the running process before clearing an interrupted lock.',
    );
  }
  try {
    fs.writeFileSync(fd, String(process.pid));
    return await fn();
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(f);
  }
}
