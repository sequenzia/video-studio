import fs from 'node:fs';
import { resolve, join } from 'node:path';
import {
  blender,
  root,
  digest,
  check,
  run,
  hash,
  dir,
  write,
  encode,
  json,
  probe,
} from './system.mjs';
export function shot(s, tl, deps) {
  const b = s.blender;
  check(fs.existsSync(blender), 'Install Blender or set VIDEO_STUDIO_BLENDER.');
  const script = join(root, 'bin/shot.py');
  const opts = {
    first: b.first ?? 1,
    count: Math.min(b.motionFrames ?? s.frames, s.frames),
    size: tl.size,
    fps: tl.fps,
    samples: b.samples ?? 24,
    engine: b.engine ?? 'cycles',
    device: b.device ?? 'cpu',
    anchor: b.anchor
      ? { object: b.anchor.object, point: b.anchor.point }
      : undefined,
  };
  check(
    ['cpu', 'metal'].includes(opts.device),
    'Blender device must be cpu or metal.',
  );
  const version = run(blender, ['--version'], {
    capture: true,
    quiet: true,
  }).split('\n')[0];
  const stamp = hash([
    opts,
    version,
    digest(script),
    deps[b.file],
    (b.dependencies || []).map((f) => [f, deps[f]]),
  ]);
  const folder = dir('.studio/shots/' + stamp);
  const movie = folder + '/clip.mp4',
    job = folder + '/job.json';
  if (!fs.existsSync(movie) || !fs.existsSync(folder + '/track.json')) {
    console.log('Blender · ' + s.id + ' · ' + s.frames + ' frames');
    write(job, opts);
    run(blender, [
      '--background',
      '--factory-startup',
      '--offline-mode',
      '--disable-autoexec',
      resolve(b.file),
      '--python-exit-code',
      '1',
      '--python',
      script,
      '--',
      resolve(job),
    ]);
    const tmp = folder + '/new.mp4';
    encode(
      '-y',
      '-framerate',
      String(tl.fps),
      '-start_number',
      '0',
      '-i',
      folder + '/frame-%06d.png',
      '-frames:v',
      String(opts.count),
      '-c:v',
      'libx264',
      '-crf',
      '12',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      tmp,
    );
    check(
      Number(probe(tmp).streams[0]?.nb_frames) === opts.count,
      'Incomplete Blender shot.',
    );
    fs.renameSync(tmp, movie);
  } else console.log('Cached Blender shot · ' + s.id);
  const track = json(folder + '/track.json');
  if (opts.count < s.frames) {
    const still = folder + '/hold-' + s.frames + '.mp4';
    if (!fs.existsSync(still)) {
      const pending = folder + '/hold-tmp.mp4';
      encode(
        '-y',
        '-i',
        movie,
        '-vf',
        'tpad=stop_mode=clone:stop=' + (s.frames - opts.count),
        '-c:v',
        'libx264',
        '-crf',
        '12',
        '-pix_fmt',
        'yuv420p',
        pending,
      );
      check(
        Number(probe(pending).streams[0]?.nb_frames) === s.frames,
        'Incomplete Blender hold.',
      );
      fs.renameSync(pending, still);
    }
    return { movie: still, track };
  }
  return { movie, track };
}
