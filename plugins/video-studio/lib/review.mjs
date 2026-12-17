import { basename, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  hf,
  probe,
  encode,
  write,
  clean,
  dir,
  check,
  mediaTool,
} from './system.mjs';
import { current } from './compose.mjs';

export function frames() {
  const b = current();
  const times = b.shots.map((s) => (s.start + 0.6 * s.duration).toFixed(4));
  hf(
    [
      'snapshot',
      '--at',
      times.join(','),
      '--out',
      resolve('review', 'stills-' + Date.now()),
    ],
    'video',
  );
}
function volume(path) {
  const r = audioSummary(path);
  const get = (k) => r.match(new RegExp(k + ': ([-.0-9inf]+) dB'))?.[1] ?? null;
  return { peakDb: get('max_volume'), meanDb: get('mean_volume') };
}
function audioSummary(path) {
  const res = spawnSync(
    mediaTool('ffmpeg'),
    [
      '-nostdin',
      '-hide_banner',
      '-i',
      path,
      '-vn',
      '-af',
      'volumedetect',
      '-f',
      'null',
      '-',
    ],
    { encoding: 'utf8', env: clean },
  );
  check(res.status === 0, 'Could not decode audio');
  return res.stderr;
}
export function review(file, expected) {
  const src = resolve(file);
  const info = probe(src),
    v = info.streams.find((s) => s.codec_type === 'video');
  check(v, 'No video stream found');
  const audio = info.streams.some((s) => s.codec_type === 'audio');
  const seconds = Number(v.duration || info.format.duration);
  check(seconds > 0, 'Invalid duration.');
  const warnings = [],
    issues = [];
  const [a, b] = v.avg_frame_rate.split('/').map(Number),
    fps = a / b;
  if (expected) {
    if (v.width !== expected.size[0] || v.height !== expected.size[1])
      issues.push('Unexpected frame dimensions');
    if (Math.abs(seconds - expected.total) > 1 / expected.fps + 0.001)
      issues.push('Duration mismatch');
    if (Math.abs(fps - expected.fps) > 0.01)
      issues.push('Unexpected frame rate');
    if (v.nb_frames && Math.abs(Number(v.nb_frames) - expected.frames) > 1)
      issues.push('Unexpected frame count');
    if (expected.hasAudio && !audio) issues.push('Missing soundtrack');
  }
  const levels = audio ? volume(src) : null;
  if (levels && Number(levels.peakDb) >= -0.1)
    warnings.push('Audio peaks near full scale');
  if (levels && Number(levels.meanDb) < -60)
    warnings.push('Check very quiet soundtrack');
  const folder = dir('review/run-' + Date.now());
  const times =
    expected?.shots.flatMap((s) =>
      [0.15, 0.55, 0.9].map(
        (r) => s.start + Math.floor(s.frames * r) / expected.fps,
      ),
    ) ?? Array.from({ length: 9 }, (_, i) => (seconds * (i + 0.5)) / 9);
  const samples =
    times.length > 36
      ? Array.from(
          { length: 36 },
          (_, i) => times[Math.round((i * (times.length - 1)) / 35)],
        )
      : times;
  for (const [i, t] of samples.entries()) {
    encode(
      '-ss',
      String(Math.max(0, Math.min(t, seconds - 1 / (fps || 30)))),
      '-i',
      src,
      '-frames:v',
      '1',
      '-vf',
      'scale=480:270:force_original_aspect_ratio=decrease,pad=480:270:(ow-iw)/2:(oh-ih)/2:color=0x121212',
      '-q:v',
      '2',
      folder + '/frame-' + String(i).padStart(3, '0') + '.jpg',
    );
  }
  encode(
    '-framerate',
    '1',
    '-start_number',
    '0',
    '-i',
    folder + '/frame-%03d.jpg',
    '-vf',
    'tile=3x' + Math.ceil(samples.length / 3) + ':padding=3:margin=3',
    '-frames:v',
    '1',
    '-q:v',
    '2',
    folder + '/sheet.jpg',
  );
  const report = {
    file: basename(src),
    seconds,
    width: v.width,
    height: v.height,
    frames: Number(v.nb_frames),
    fps,
    audio,
    levels,
    sampleTimes: samples,
    issues,
    warnings,
  };
  write(folder + '/report.json', report);
  console.log('Review · ' + folder + '/sheet.jpg · ' + folder + '/report.json');
  console.log(JSON.stringify({ ...report, sampleTimes: undefined }));
  check(!issues.length, issues.join(', '));
  return report;
}
export function render(quality) {
  check(
    ['draft', 'delivery'].includes(quality),
    'Choose render draft or render delivery.',
  );
  const b = current();
  const file = resolve('renders', quality + '-' + Date.now() + '.mp4');
  hf(
    ['render', '--quality', quality, '--output', file, '--workers', '3'],
    'video',
  );
  review(file, b);
  console.log('Local export · ' + file);
}
