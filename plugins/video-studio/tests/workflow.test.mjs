import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import {
  validate,
  init,
  project,
  schedule,
  presets,
  captions,
} from '../lib/project.mjs';
import { build, current } from '../lib/compose.mjs';
import { review } from '../lib/review.mjs';
import { voicePlan, voices } from '../lib/voice.mjs';
import {
  write,
  read,
  json,
  check,
  clean,
  folders,
  root,
  encode,
  lock,
} from '../lib/system.mjs';

const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'Video Studio tests '));
const initial = process.cwd();
process.chdir(temp);
test.after(() => {
  process.chdir(initial);
  fs.rmSync(temp, { recursive: true, force: true });
});
function go(dir) {
  process.chdir(temp);
  process.chdir(dir);
}
test('every preset initializes and validates, including packed 3D assets', () => {
  for (const preset of Object.keys(presets)) {
    process.chdir(temp);
    init(preset, { preset });
    go(preset);
    const p = project().p;
    assert.ok(p.scenes.length);
    if (!p.scenes.some((s) => s.narration)) assert.ok(schedule(p).total > 0);
  }
});
test('beat rounding has no cumulative frame drift', () => {
  go('music');
  const p = project().p;
  p.fps = 24;
  p.bpm = 113;
  p.scenes = Array.from({ length: 200 }, (_, i) => ({
    id: 's' + i,
    timing: 'beats',
    beats: 1,
  }));
  const timeline = schedule(validate(p));
  assert.equal(timeline.frames, Math.round((200 * 24 * 60) / 113));
  assert.ok(
    timeline.scenes.every(
      (s, i) =>
        !i ||
        s.frame ===
          timeline.scenes[i - 1].frame + timeline.scenes[i - 1].frames,
    ),
  );
});
test('no project credentials, invalid timeline or path traversal', () => {
  go('editorial');
  const p = project().p;
  assert.throws(() => validate({ ...p, voice: { token: 'forbidden' } }));
  assert.throws(() => validate({ ...p, scenes: [p.scenes[0], p.scenes[0]] }));
  assert.throws(() => validate({ ...p, fps: 0 }));
  p.scenes[0] = { id: 'bad', timing: 'clip', clip: 'assets/../studio.json' };
  write('studio.json', p);
  assert.throws(project);
  assert.equal(clean.ELEVENLABS_API_KEY, undefined);
  assert.equal(clean.HEYGEN_API_KEY, undefined);
  assert.equal(clean.ORT_DISABLE_TELEMETRY, '1');
  assert.equal(clean.HYPERFRAMES_NO_TELEMETRY, '1');
});
test('local builds, escaped text, stale inputs and direct edits', async () => {
  go('social');
  folders();
  const p = project().p;
  p.scenes[0].heading = '<script>alert(1)</script>';
  write('studio.json', p);
  await build();
  assert.equal(current().frames, 120);
  assert.match(read('video/index.html'), /&lt;script&gt;/);
  p.fps = 24;
  write('studio.json', p);
  assert.throws(current);
  await build();
  assert.equal(current().frames, 96);
  fs.appendFileSync('video/index.html', '<!--human-->');
  await assert.rejects(build, /Generated/);
  assert.ok(read('video/index.html').endsWith('<!--human-->'));
});
test('a project lock prevents parallel writes', async () => {
  go('art');
  folders();
  await lock(async () => {
    await assert.rejects(
      lock(async () => {}),
      /Another job/,
    );
  });
  assert.ok(!fs.existsSync('.studio/busy.lock'));
});
test('paid narration requires approval of exact uncached text and provider. Mock only', async () => {
  go('research');
  folders();
  const p = project().p;
  const o = { provider: 'elevenlabs', voice: 'TEST_VOICE' };
  p.scenes[2].narration = p.scenes[0].narration;
  const plan = voicePlan(p, o);
  assert.equal(plan.jobs.length, 2);
  const args = { ...o, approve: plan.report.approvalCode };
  let calls = 0,
    reads = 0;
  const token = () => {
    reads++;
    return 'test-only';
  };
  encode(
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=400:duration=0.4',
    '-ar',
    '44100',
    'fixture.mp3',
  );
  const transport = async (url, req) => {
    assert.ok(
      url.startsWith('https://api.elevenlabs.io/v1/text-to-speech/TEST_VOICE?'),
    );
    assert.equal(req.headers['xi-api-key'], 'test-only');
    assert.deepEqual(Object.keys(JSON.parse(req.body)).sort(), [
      'model_id',
      'text',
    ]);
    assert.equal(req.redirect, 'error');
    calls++;
    return new Response(fs.readFileSync('fixture.mp3'), {
      headers: { 'content-type': 'audio/mpeg' },
    });
  };
  await assert.rejects(voices(plan, o, transport, token));
  await assert.rejects(
    voices(plan, { ...o, approve: 'stale' }, transport, token),
  );
  assert.deepEqual([calls, reads], [0, 0]);
  const files = await voices(plan, args, transport, token);
  const result = schedule(p, files);
  assert.equal(result.scenes.length, 3);
  assert.ok(captions(result.scenes).includes('00:00:00,000'));
  assert.deepEqual([calls, reads], [2, 1]);
  await voices(voicePlan(p, o), o, transport, token);
  assert.equal(calls, 2);
  p.scenes[1].narration += ' Changed line.';
  const again = voicePlan(p, o);
  assert.equal(again.jobs.length, 1);
  await assert.rejects(voices(again, args, transport, token));
  await assert.rejects(
    voices(
      again,
      { ...o, approve: again.report.approvalCode },
      async () => {
        calls++;
        return new Response('', { status: 429 });
      },
      token,
    ),
    /429/,
  );
  assert.equal(calls, 3);
});
test('clip trims, music, effects, local speech and overrun guard', async () => {
  go('software');
  folders();
  encode(
    '-f',
    'lavfi',
    '-i',
    'color=0x123456:size=320x180:rate=30:duration=1',
    '-c:v',
    'libx264',
    'assets/movie.mp4',
  );
  encode(
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=200:duration=1.2',
    'assets/music.wav',
  );
  const p = project().p;
  p.scenes = [
    {
      id: 'first',
      timing: 'clip',
      clip: 'assets/movie.mp4',
      offset: 0.2,
      layout: 'clean',
    },
  ];
  p.music = { file: 'assets/music.wav' };
  p.effects = [{ file: 'assets/music.wav', scene: 'first', at: 0.5 }];
  write('studio.json', p);
  const meta = await build();
  assert.equal(meta.frames, 24);
  assert.equal(meta.hasAudio, true);
  assert.match(read('video/index.html'), /audio-fx-0/);
  p.scenes[0].audio = 'assets/music.wav';
  assert.throws(() => schedule(p), /Speech runs past/);
});
test('audio review decodes a file with spaces and shell punctuation', () => {
  go('software');
  const file = 'renders/Media & sound (draft).mp4';
  encode(
    '-i',
    'assets/movie.mp4',
    '-i',
    'assets/music.wav',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-shortest',
    file,
  );
  const report = review(file);
  assert.ok(report.audio);
  assert.ok(Number(report.levels.peakDb) < 0);
  assert.ok(Number(report.levels.meanDb) > -60);
});
test('the model preset bundles Three.js and stages the local GLB', async () => {
  go('model');
  folders();
  const summary = await build();
  assert.equal(summary.shots[0].engine, 'three');
  assert.match(read('video/index.html'), /media\/[a-f0-9]{64}\.glb/);
  assert.ok(fs.statSync('video/media/three.min.js').size > 0);
});
test('invalid Blender blocks only Blender builds and bad Chrome paths never fall back', () => {
  const studio = (project, cmd) =>
    spawnSync(process.execPath, [path.join(root, 'bin/studio.mjs'), cmd], {
      cwd: path.join(temp, project),
      env: {
        ...process.env,
        VIDEO_STUDIO_BLENDER: path.join(temp, 'Missing Blender.exe'),
        VIDEO_STUDIO_BROWSER: path.join(temp, 'Missing Chrome.exe'),
      },
      encoding: 'utf8',
    });
  const product = studio('product', 'build');
  assert.equal(product.status, 1);
  assert.match(product.stderr, /VIDEO_STUDIO_BLENDER.*Missing Blender/);
  assert.equal(studio('model', 'build').status, 0);
  const chrome = studio('model', 'check');
  assert.equal(chrome.status, 1);
  assert.match(chrome.stderr, /VIDEO_STUDIO_BROWSER.*Missing Chrome/);
});
