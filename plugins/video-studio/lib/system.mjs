import * as fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { discoverTools, executable, root, runtimePaths } from './platform.mjs';

const paths = runtimePaths();
const { runtime: R, clean, python } = paths;
const tools = discoverTools(paths);
export { root, R, clean };
export const vendor = (p) => path.join(R, 'node_modules', p);
const setup = 'Run node "' + path.join(root, 'bin/setup.mjs') + '"';
if (tools.browser) clean.HYPERFRAMES_BROWSER_PATH = tools.browser;
if (tools.ffmpeg) clean.HYPERFRAMES_FFMPEG_PATH = tools.ffmpeg;
if (tools.ffprobe) clean.HYPERFRAMES_FFPROBE_PATH = tools.ffprobe;

export function mediaTool(name) {
  check(
    tools[name],
    'Missing ' + name + '. Add FFmpeg with libx264 and FFprobe to PATH.',
  );
  return tools[name];
}
function application(file, name, variable) {
  check(
    file &&
      path.isAbsolute(file) &&
      (!paths.windows || /\.exe$/i.test(file)) &&
      executable(file),
    (process.env[variable]
      ? 'Invalid ' + variable + ' path: ' + file + '. '
      : '') +
      'Install ' +
      name +
      ' or set ' +
      variable +
      ' to its absolute executable path.',
  );
  return file;
}
export const blenderPath = () =>
  application(tools.blender, 'Blender', 'VIDEO_STUDIO_BLENDER');
const browserPath = () =>
  application(tools.browser, 'Google Chrome', 'VIDEO_STUDIO_BROWSER');
export function fail(msg) {
  throw new Error(msg);
}
export function check(ok, msg) {
  if (!ok) fail(msg);
}
export function run(
  cmd,
  args,
  { capture = false, cwd, quiet = false, input } = {},
) {
  return execFileSync(cmd, args, {
    cwd,
    env: clean,
    input,
    stdio: [
      input === undefined ? 'ignore' : 'pipe',
      capture ? 'pipe' : 'inherit',
      quiet ? 'pipe' : 'inherit',
    ],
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
  const relative = path.relative(path.resolve('assets'), real);
  check(
    !path.isAbsolute(relative) &&
      relative.split(path.sep)[0] !== '..' &&
      fs.statSync(real).isFile(),
    'Invalid asset ' + file,
  );
  return file;
}
export function hf(args, cwd = '.', capture = false) {
  const entry = vendor('hyperframes/bin/hyperframes.mjs');
  check(fs.existsSync(entry), 'Missing runtime. ' + setup);
  check(
    !fs.existsSync(path.join(cwd, '.env')),
    'Remove the .env from the video folder before running HyperFrames.',
  );
  if (['check', 'snapshot', 'preview', 'render'].includes(args[0]))
    browserPath();
  if (args[0] === 'render') {
    mediaTool('ffmpeg');
    mediaTool('ffprobe');
  }
  return run(process.execPath, [entry, ...args], { capture, cwd });
}
export function probe(file) {
  return JSON.parse(
    run(
      mediaTool('ffprobe'),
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
  return run(mediaTool('ffmpeg'), [
    '-hide_banner',
    '-nostdin',
    '-v',
    'error',
    ...args,
  ]);
}
export function doctor() {
  console.log(
    'Video Studio ' + json(path.join(root, 'plugin.json')).version + '   ' + R,
  );
  console.log('Python   ' + python);
  check(
    fs.existsSync(vendor('hyperframes/bin/hyperframes.mjs')) &&
      executable(python),
    'Missing or incomplete runtime. ' + setup,
  );
  for (const name of ['ffmpeg', 'ffprobe']) {
    const cmd = mediaTool(name);
    const version = run(cmd, ['-version'], { capture: true }).split(/\r?\n/)[0];
    console.log(version + '   ' + cmd);
  }
  try {
    encode(
      '-f',
      'lavfi',
      '-i',
      'color=size=16x16',
      '-frames:v',
      '1',
      '-c:v',
      'libx264',
      '-f',
      'null',
      '-',
    );
  } catch {
    fail('Could not encode H.264. Install FFmpeg with libx264 on PATH.');
  }
  console.log('H.264 (libx264) ready');
  console.log('Chrome   ' + browserPath());
  try {
    run(python, ['-I', '-c', 'import kokoro_onnx, soundfile']);
  } catch {
    fail('Kokoro import failed with ' + python + '. ' + setup);
  }
  console.log('HyperFrames ' + hf(['--version'], R, true).trim());
  const tel = JSON.parse(hf(['telemetry', 'status', '--json'], R, true));
  check(tel.enabled === false, 'Unexpected telemetry state');
  console.log(
    'Kokoro ready   HyperFrames telemetry off   ONNX telemetry opt-out set',
  );
  try {
    const file = blenderPath();
    const version = run(file, ['--version'], { capture: true, quiet: true });
    console.log(version.split(/\r?\n/)[0] + '   ' + file);
  } catch (error) {
    console.log('Blender optional, unavailable. ' + error.message);
  }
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
