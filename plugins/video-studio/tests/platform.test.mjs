import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { discoverTools, root, runtimePaths } from '../lib/platform.mjs';
import { blenderDevice } from '../lib/project.mjs';

const win = (overrides = {}) =>
  runtimePaths({
    platform: 'win32',
    arch: 'x64',
    home: 'C:\\Users\\Test User',
    env: {
      LocalAppData: 'D:\\User Data',
      ProgramFiles: 'C:\\Program Files',
      'ProgramFiles(x86)': 'C:\\Program Files (x86)',
      Path: ';"C:\\Media Tools";.;relative;D:\\Programs',
      ...overrides,
    },
  });

test('Windows shares a native runtime, Python and filtered child environment', () => {
  const required = {
    SystemRoot: 'C:\\Windows',
    USERPROFILE: 'C:\\Users\\Test User',
    APPDATA: 'D:\\Roaming',
    TEMP: 'D:\\Temp',
    TMP: 'D:\\Temp',
  };
  const { clean, runtime, python } = win({
    ...required,
    ElevenLabs_Api_Key: 'secret',
    HEYGEN_ACCESS_TOKEN: 'secret',
    HYPERFRAMES_API_KEY: 'secret',
    NODE_OPTIONS: 'secret',
    PYTHONPATH: 'secret',
  });
  assert.equal(runtime, 'D:\\User Data\\Video Studio\\v1');
  assert.equal(python, runtime + '\\.venv\\Scripts\\python.exe');
  assert.equal(clean.HYPERFRAMES_PYTHON, python);
  assert.equal(clean.PATH, 'C:\\Media Tools;D:\\Programs');
  assert.equal(clean.LOCALAPPDATA, 'D:\\User Data');
  assert.equal(clean.Path, undefined);
  assert.ok(!Object.values(clean).includes('secret'));
  for (const [key, value] of Object.entries(required))
    assert.equal(clean[key], value);
  assert.equal(clean.ORT_DISABLE_TELEMETRY, '1');
  assert.equal(clean.HYPERFRAMES_NO_TELEMETRY, '1');
  assert.equal(
    win({ VIDEO_STUDIO_HOME: 'E:/My Runtime' }).runtime,
    'E:\\My Runtime',
  );
});

test('Windows rejects ambiguous, root, network and device runtime paths', () => {
  for (const target of [
    '..',
    'C:foo',
    '\\foo',
    'C:\\',
    '\\\\host\\share\\x',
    '\\\\?\\C:\\folder',
    'D:\\video.',
    'C:\\NUL',
    'C:\\folder:stream',
  ])
    assert.throws(
      () => win({ VIDEO_STUDIO_HOME: target }),
      /VIDEO_STUDIO_HOME/,
    );
});

test('Windows resolves local and system Chrome, versioned Blender and PATH tools', () => {
  const user = 'D:\\User Data\\Google\\Chrome\\Application\\chrome.exe';
  const system =
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe';
  const foundation = 'C:\\Program Files\\Blender Foundation';
  const files = new Set([
    user,
    foundation + '\\Blender 4.9\\blender.exe',
    foundation + '\\Blender 4.10\\blender.exe',
    'C:\\Media Tools\\ffmpeg.exe',
    'D:\\Programs\\ffprobe.exe',
  ]);
  const resolve = (env) =>
    discoverTools(
      win(env),
      (file) => files.has(file),
      (dir) =>
        dir === foundation ? ['Blender 4.9', 'Blender 4.10', 'Other'] : [],
    );
  assert.deepEqual(resolve(), {
    browser: user,
    blender: foundation + '\\Blender 4.10\\blender.exe',
    ffmpeg: 'C:\\Media Tools\\ffmpeg.exe',
    ffprobe: 'D:\\Programs\\ffprobe.exe',
  });
  files.add(system);
  files.add('D:\\Programs\\blender.exe');
  assert.equal(resolve().browser, system);
  assert.equal(resolve().blender, 'D:\\Programs\\blender.exe');
  assert.equal(resolve({ VIDEO_STUDIO_BROWSER: 'bad' }).browser, 'bad');
  assert.equal(resolve({ VIDEO_STUDIO_BLENDER: 'bad' }).blender, 'bad');
  assert.equal(resolve({ Path: '' }).ffmpeg, undefined);
});

test('Apple Silicon keeps app paths, POSIX Python and PATH-first media tools', () => {
  const paths = runtimePaths({
    platform: 'darwin',
    arch: 'arm64',
    env: { PATH: '/bin' },
    home: '/Users/test',
  });
  const runtime = '/Users/test/Library/Application Support/Video Studio/v1';
  assert.equal(paths.runtime, runtime);
  assert.equal(paths.python, runtime + '/.venv/bin/python');
  const tools = discoverTools(
    paths,
    (file) =>
      file === '/bin/ffmpeg' ||
      file.endsWith('/@ffprobe-installer/darwin-arm64/ffprobe'),
  );
  assert.equal(tools.ffmpeg, '/bin/ffmpeg');
  assert.equal(
    tools.ffprobe,
    runtime + '/node_modules/@ffprobe-installer/darwin-arm64/ffprobe',
  );
  assert.match(tools.browser, /^\/Applications\/Google Chrome/);
  assert.match(tools.blender, /^\/Applications\/Blender/);
});

test('Cycles defaults to CPU and rejects unsupported devices before rendering', () => {
  assert.equal(blenderDevice({}, 'win32'), 'cpu');
  assert.equal(blenderDevice({ device: 'metal' }, 'darwin'), 'metal');
  assert.throws(() => blenderDevice({ device: 'metal' }, 'win32'), /cpu/);
  assert.throws(
    () => blenderDevice({ device: 'metal', engine: 'eevee' }, 'darwin'),
    /Cycles/,
  );
  assert.throws(() => blenderDevice({ device: 'cuda' }, 'win32'));
});

test('setup refuses unrelated directories, projects and redirected writes', (t) => {
  const temp = fs.mkdtempSync(path.join(tmpdir(), 'Studio setup '));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const reject = (dir, pattern) => {
    const result = spawnSync(
      process.execPath,
      [path.join(root, 'bin/setup.mjs')],
      {
        env: { ...process.env, VIDEO_STUDIO_HOME: dir },
        encoding: 'utf8',
      },
    );
    assert.equal(result.status, 1);
    assert.match(result.stderr, pattern);
  };
  reject('relative', /absolute private/);
  const unrelated = path.join(temp, 'My files');
  fs.mkdirSync(unrelated);
  fs.writeFileSync(path.join(unrelated, 'keep'), 'mine');
  reject(unrelated, /unrelated/);
  const link = path.join(temp, 'redirect');
  fs.symlinkSync(unrelated, link, 'junction');
  reject(link, /link|junction/);
  reject(path.join(link, 'runtime'), /link|junction/);
  const runtime = path.join(temp, 'Runtime');
  fs.mkdirSync(runtime);
  fs.writeFileSync(path.join(runtime, '.video-studio'), '');
  fs.symlinkSync(unrelated, path.join(runtime, '.venv'), 'junction');
  reject(runtime, /Unsafe runtime/);
  const linked = path.join(temp, 'Linked manifest');
  fs.mkdirSync(linked);
  fs.writeFileSync(path.join(linked, '.video-studio'), '');
  fs.linkSync(path.join(unrelated, 'keep'), path.join(linked, 'package.json'));
  reject(linked, /Unsafe runtime file/);
  assert.equal(fs.readFileSync(path.join(unrelated, 'keep'), 'utf8'), 'mine');
  assert.deepEqual(fs.readdirSync(unrelated), ['keep']);
  fs.writeFileSync(path.join(temp, 'studio.json'), '{}');
  reject(path.join(temp, 'inside'), /outside project/);
  assert.ok(!fs.existsSync(path.join(temp, 'inside')));
});

test('doctor prints a native setup command and does not create a missing runtime', (t) => {
  const temp = fs.mkdtempSync(path.join(tmpdir(), 'Missing runtime '));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  const runtime = path.join(temp, 'new');
  const result = spawnSync(
    process.execPath,
    [path.join(root, 'bin/studio.mjs'), 'doctor'],
    {
      env: { ...process.env, VIDEO_STUDIO_HOME: runtime },
      encoding: 'utf8',
    },
  );
  assert.equal(result.status, 1);
  assert.ok(
    result.stderr.includes('node "' + path.join(root, 'bin/setup.mjs') + '"'),
  );
  assert.ok(!fs.existsSync(runtime));
});
