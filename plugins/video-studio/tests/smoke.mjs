// Run after setup. Keep the project for inspection of the cut and typography.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const parent = fs.mkdtempSync(path.join(tmpdir(), 'Video Studio '));
const kokoro = process.argv.includes('--kokoro');
const preset = kokoro ? 'research' : 'editorial';
const project = path.join(parent, preset + ' & type');
const cli = path.resolve(import.meta.dirname, '../bin/studio.mjs');
const studio = (...args) =>
  execFileSync(process.execPath, [cli, ...args], { stdio: 'inherit' });

console.log('Smoke project · ' + project);
studio('init', project, '--preset', preset, '--size', 'hd', '--fps', '30');
process.chdir(project);
studio('build');
if (kokoro) {
  const cached = () =>
    fs
      .readdirSync('.studio/audio')
      .sort()
      .map((file) => [
        file,
        fs.statSync(path.join('.studio/audio', file)).mtimeMs,
      ]);
  const first = cached();
  assert.equal(first.length, 3);
  studio('build');
  assert.deepEqual(cached(), first);
  const captions = fs.readFileSync('review/captions.srt', 'utf8');
  for (const scene of JSON.parse(fs.readFileSync('studio.json', 'utf8')).scenes)
    assert.ok(captions.includes(scene.narration));
}
studio('check');
studio('stills');
studio('render', 'draft');

const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const review = fs.readdirSync('review');
const folder = (prefix) =>
  path.join(
    'review',
    review.find((dir) => dir.startsWith(prefix)),
  );
const report = read(path.join(folder('run-'), 'report.json'));
assert.equal(report.width, 1280);
assert.equal(report.height, 720);
assert.equal(report.fps, 30);
if (kokoro) {
  assert.ok(report.audio && report.levels.meanDb !== null);
  assert.ok(Number(report.levels.meanDb) > -60);
} else {
  assert.equal(read('review/timeline.json').shots[1].frame, 96);
  assert.equal(report.frames, 186);
  assert.equal(report.seconds, 6.2);
}
assert.deepEqual(report.issues, []);
assert.ok(fs.statSync(path.join('renders', report.file)).size);
assert.ok(fs.statSync(path.join(folder('run-'), 'sheet.jpg')).size);
assert.ok(fs.readdirSync(folder('stills-')).length >= 2);
