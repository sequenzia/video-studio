import fs from 'node:fs';
import path from 'node:path';
import {
  root,
  read,
  write,
  json,
  hash,
  digest,
  check,
  local,
  length,
  probe,
} from './system.mjs';

export const presets = json(path.join(root, 'presets/formats.json'));
export const styles = json(path.join(root, 'presets/styles.json'));
export const sizes = {
  hd: [1280, 720],
  wide: [1920, 1080],
  vertical: [1080, 1920],
  square: [1080, 1080],
  portrait: [1080, 1350],
  uhd: [3840, 2160],
};
const id = (v) => typeof v === 'string' && /^[a-z][a-z0-9_-]{0,47}$/.test(v);
const num = (v, min, max, label) =>
  check(Number.isFinite(v) && v >= min && v <= max, 'Invalid ' + label);
const label = (s, k) =>
  check(s === undefined || typeof s === 'string', 'Expected text for ' + k);
const fontTags = ['heading', 'eyebrow', 'subhead', 'narration', 'caption'];
export function init(name, o) {
  const format = o.preset || 'editorial',
    p = presets[format];
  check(Object.hasOwn(presets, format), 'Unknown preset. Use presets.');
  const spec = {
    version: 1,
    title: p.title,
    preset: format,
    style: o.style || p.style,
    size: o.size || p.size || 'wide',
    fps: Number(o.fps || 30),
    voice: { provider: 'kokoro', voice: 'af_heart' },
    bpm: p.bpm || 120,
    scenes: p.scenes,
  };
  check(
    Object.hasOwn(styles, spec.style) && Object.hasOwn(sizes, spec.size),
    'Choose a listed style and size.',
  );
  check([24, 25, 30, 50, 60].includes(spec.fps), 'Unsupported fps.');
  fs.mkdirSync(name);
  const f = (n) => path.join(name, n);
  fs.mkdirSync(f('assets'));
  fs.mkdirSync(f('video'));
  for (const s of spec.scenes) {
    for (const x of [s.blender?.file, s.glb].filter(Boolean))
      fs.copyFileSync(path.join(root, x), f(x));
  }
  write(f('studio.json'), spec);
  write(
    f('brief.md'),
    '# ' +
      spec.title +
      '\n\n' +
      p.direction +
      '\n\n## Audience and intent\n\n## Visual references and rights\n\n## Source notes and uncertainties\n',
  );
  fs.copyFileSync(
    path.join(root, 'templates/design.html.in'),
    f('design.html.in'),
  );
  write(
    f('.gitignore'),
    '.env*\n.studio/\nvideo/\nrenders/\nreview/\n*.blend1\n',
  );
  console.log(
    'Created ' +
      name +
      ' · ' +
      format +
      ' · ' +
      spec.size +
      ' · ' +
      spec.fps +
      ' fps',
  );
}
export function blenderDevice(b, platform = process.platform) {
  const device = b.device ?? 'cpu';
  check(['cpu', 'metal'].includes(device), 'Choose CPU or Metal.');
  if (device === 'metal')
    check(
      platform === 'darwin' && (b.engine ?? 'cycles') === 'cycles',
      'Metal requires Cycles on macOS. Set blender.device to "cpu" or omit it.',
    );
  return device;
}
export function validate(p) {
  check(
    p?.version === 1 && Array.isArray(p.scenes) && p.scenes.length,
    'Expected version 1 and a non-empty scenes array.',
  );
  check(
    Object.hasOwn(styles, p.style) && Object.hasOwn(sizes, p.size),
    'Unknown style or size. Run presets.',
  );
  check(
    [24, 25, 30, 50, 60].includes(p.fps),
    'Choose 24, 25, 30, 50 or 60 fps.',
  );
  label(p.title, 'title');
  num(p.bpm ?? 120, 10, 500, 'bpm');
  check(
    !p.voice ||
      Object.keys(p.voice).every((k) =>
        ['provider', 'voice', 'speed', 'model'].includes(k),
      ),
    'Only provider, voice, model and speed belong in voice. Never store credentials.',
  );
  const names = new Set();
  for (const s of p.scenes) {
    check(
      id(s.id) && !names.has(s.id),
      'Scene ids must be unique lowercase slugs.',
    );
    names.add(s.id);
    for (const k of fontTags) label(s[k], s.id + '.' + k);
    if (s.narration !== undefined)
      check(
        s.narration.trim() && s.narration.length <= 2400,
        'Use 1–2400 narration characters for ' + s.id,
      );
    check(
      !(s.audio && s.narration),
      'Choose a local audio file or generated narration for ' + s.id,
    );
    check(
      ['voice', 'clip', 'fixed', 'beats'].includes(s.timing),
      'Unknown timing in ' + s.id,
    );
    if (s.timing === 'voice')
      check(
        s.audio || s.narration,
        'Voice timing needs audio or narration in ' + s.id,
      );
    if (s.timing === 'fixed')
      num(s.seconds, 1 / p.fps, 3600, s.id + '.seconds');
    if (s.timing === 'beats') num(s.beats, 0.125, 10000, s.id + '.beats');
    if (s.timing === 'clip') check(s.clip, 'Missing clip for ' + s.id);
    if (s.hold !== undefined)
      check(s.timing === 'voice', 'hold only applies to voice timing.');
    num(s.hold ?? 0, 0, 60, 'hold');
    num(s.offset ?? 0, 0, 86400, 'offset');
    check(
      [s.clip, s.image, s.blender, s.glb, s.graphic].filter(Boolean).length <=
        1,
      'Choose one background per scene.',
    );
    if (s.graphic)
      check(
        ['orbit', 'waves', 'bars', 'grid'].includes(s.graphic),
        'Unknown graphic',
      );
    if (s.layout)
      check(
        ['left', 'center', 'clean', 'bottom'].includes(s.layout),
        'Unsupported layout',
      );

    if (s.blender) {
      const b = s.blender;
      check(b.file?.endsWith('.blend'), 'Blender requires a local .blend file');
      check(
        ['cycles', 'eevee'].includes(b.engine ?? 'cycles'),
        'Choose cycles or eevee.',
      );
      num(b.samples ?? 24, 1, 4096, 'samples');
      num(b.first ?? 1, 0, 100000, 'first');
      check(
        Number.isInteger(b.first ?? 1) && Number.isInteger(b.samples ?? 24),
        'Use integer first and samples.',
      );
      if (b.motionFrames !== undefined)
        check(
          Number.isInteger(b.motionFrames) && b.motionFrames > 0,
          'motionFrames must be positive.',
        );
      blenderDevice(b);
      if (b.anchor)
        check(
          b.anchor.object &&
            typeof b.anchor.label === 'string' &&
            Array.isArray(b.anchor.point) &&
            b.anchor.point.length === 3 &&
            b.anchor.point.every(Number.isFinite),
          'Invalid anchor',
        );
      if (b.dependencies)
        check(
          Array.isArray(b.dependencies),
          'Use an array of Blender dependencies.',
        );
    }
    if (s.glb) check(s.glb.endsWith('.glb'), 'Use a self-contained GLB file.');
    if (s.sourceVolume !== undefined) {
      check(s.clip, 'sourceVolume needs a video clip');
      num(s.sourceVolume, 0, 1, 'sourceVolume');
    }
  }
  if (p.music) {
    check(p.music.file, 'Missing music file');
    num(p.music.volume ?? 0.16, 0, 1, 'music volume');
    num(p.music.offset ?? 0, 0, 86400, 'music offset');
  }
  if (p.effects) check(Array.isArray(p.effects), 'effects must be an array');
  for (const e of p.effects || []) {
    check(names.has(e.scene) && e.file, 'Unknown sound cue or missing file');
    num(e.volume ?? 0.6, 0, 1, 'effect volume');
    num(e.at ?? 0, 0, 3600, 'effect offset');
  }
  return p;
}
export function dependencies(p) {
  const files = new Set([
    p.music?.file,
    ...(p.effects || []).map((e) => e.file),
  ]);
  for (const s of p.scenes)
    for (const f of [
      s.clip,
      s.image,
      s.glb,
      s.audio,
      s.blender?.file,
      ...(s.blender?.dependencies || []),
    ])
      files.add(f);
  return [...files].filter(Boolean).map((f) => [local(f), digest(f)]);
}
export function project() {
  const p = validate(json('studio.json'));
  const design = read('design.html.in');
  for (const key of ['body', 'total', 'width', 'height', 'fps', 'scenes'])
    check(
      design.includes('{{' + key + '}}'),
      'Missing {{' + key + '}} in design.html.in',
    );
  const deps = Object.fromEntries(dependencies(p));
  return {
    p,
    design,
    deps,
    signature: hash([
      p,
      design,
      deps,
      styles[p.style],
      json(path.join(root, 'plugin.json')).version,
    ]),
  };
}
export const sec = (frames, fps) => +(frames / fps).toFixed(7);
export function schedule(p, voiceFiles = {}) {
  let cursor = 0,
    ideal = 0;
  const fps = p.fps;
  const scenes = p.scenes.map((s) => {
    const speech = s.audio || voiceFiles[s.id];
    const voiceSeconds = speech ? length(speech) : 0;
    const mediaSeconds = s.clip ? length(s.clip, 'video') - (s.offset || 0) : 0;
    const { timing } = s;
    let n;
    if (timing === 'voice') {
      check(speech, 'Missing voice for ' + s.id);
      n = Math.ceil(voiceSeconds * fps) + Math.round((s.hold ?? 0.3) * fps);
    } else if (timing === 'clip') n = Math.floor(mediaSeconds * fps + 1e-4);
    else if (timing === 'fixed') n = Math.round(s.seconds * fps);
    else n = (s.beats * 60 * fps) / (p.bpm ?? 120);
    ideal += n;
    const end = Math.round(ideal),
      frames = end - cursor;
    check(frames > 0, 'Empty shot ' + s.id);
    check(
      voiceSeconds <= frames / fps + 0.00001,
      'Speech runs past ' + s.id + '. Extend the shot or use voice timing.',
    );
    if (s.clip)
      check(
        mediaSeconds + 0.5 / fps >= frames / fps,
        'Video ends before ' + s.id + '. Trim or extend the source.',
      );
    if (s.sourceVolume)
      check(
        probe(s.clip).streams.some((t) => t.codec_type === 'audio'),
        'No source audio in ' + s.clip,
      );
    const result = {
      ...s,
      speech,
      voiceSeconds,
      frame: cursor,
      frames,
      start: sec(cursor, fps),
      duration: sec(frames, fps),
    };
    cursor = end;
    return result;
  });
  const effects = (p.effects || []).map((e) => {
    const shot = scenes.find((s) => s.id === e.scene);
    const at = shot.start + (e.at || 0);
    check(at < shot.start + shot.duration, 'Effect starts outside ' + e.scene);
    return {
      ...e,
      start: at,
      duration: Math.min(length(e.file), cursor / fps - at),
    };
  });
  const total = sec(cursor, fps);
  const music = p.music
    ? {
        ...p.music,
        duration: Math.min(total, length(p.music.file) - (p.music.offset || 0)),
      }
    : null;
  if (music) check(music.duration > 0, 'Music offset is past the end.');
  return {
    scenes,
    effects,
    music,
    frames: cursor,
    total,
    fps,
    size: sizes[p.size],
  };
}
function stamp(t) {
  const n = Math.round(t * 1000);
  return (
    [
      Math.floor(n / 3600000),
      Math.floor(n / 60000) % 60,
      Math.floor(n / 1000) % 60,
    ]
      .map((v) => String(v).padStart(2, '0'))
      .join(':') +
    ',' +
    String(n % 1000).padStart(3, '0')
  );
}
export function captions(scenes) {
  return (
    scenes
      .filter((s) => s.caption ?? s.narration)
      .map((s, i) =>
        [
          i + 1,
          stamp(s.start) +
            ' --> ' +
            stamp(s.start + (s.voiceSeconds || s.duration)),
          (s.caption ?? s.narration).replace(/\s+/g, ' '),
        ].join('\n'),
      )
      .join('\n\n') + '\n'
  );
}
