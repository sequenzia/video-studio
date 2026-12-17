import fs from 'node:fs';
import { join, extname } from 'node:path';
import {
  R,
  run,
  root,
  read,
  json,
  write,
  digest,
  vendor,
  blenderPath,
  guardGenerated,
  check,
  fail,
} from './system.mjs';
import { schedule, styles, captions, project } from './project.mjs';
import { voicePlan, voices } from './voice.mjs';
import { shot } from './shots.mjs';
const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const safeJS = (x) => JSON.stringify(x).replaceAll('<', '\\u003c');
function buildThree() {
  // Keep licensed Three.js vendor code separate from the seek-driven composition.
  // HyperFrames recognizes UMD library banners. Author code remains independently lintable.
  const source =
    "export {WebGLRenderer,Scene,PerspectiveCamera,LoadingManager,Box3,Vector3,Group,DirectionalLight,HemisphereLight,AnimationMixer,LoopOnce} from 'three';export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'";
  // With npm lifecycle scripts disabled, esbuild's entry is the JS launcher.
  // Start it in the filtered environment before it spawns its native binary.
  const bundle = run(
    process.execPath,
    [
      vendor('esbuild/bin/esbuild'),
      '--bundle',
      '--format=iife',
      '--global-name=ThreeBundle',
      '--minify',
    ],
    { cwd: R, input: source, capture: true },
  );
  const license = read(vendor('three/LICENSE'));
  const header =
    read(vendor('three/build/three.module.js')).split('*/')[0] + '*/';
  const umd =
    header +
    '\n(function (root, factory) { if(typeof define==="function" && define.amd) define([],factory); else root.StudioThree=factory(); })(this,function(){\n' +
    bundle +
    '\nreturn ThreeBundle;});';
  write('video/media/three.min.js', umd);
  write('video/media/three-license.txt', license);
  write('video/media/three-stage.js', read(join(root, 'templates/model.js')));
}
function stage(file, ext = extname(file).toLowerCase()) {
  const id = digest(file);
  check(/^\.[a-z0-9]+$/.test(ext), 'Unsupported asset extension.');
  const rel = 'media/' + id + ext,
    f = 'video/' + rel;
  if (!fs.existsSync(f) || digest(f) !== id) {
    const stage = f + '.tmp-' + process.pid;
    fs.copyFileSync(file, stage, fs.constants.COPYFILE_EXCL);
    fs.renameSync(stage, f);
  }
  return rel;
}
function audio(id, file, start, duration, track, volume = 1, offset = 0) {
  return (
    '<audio class="clip" id="audio-' +
    id +
    '" data-start="' +
    start +
    '" data-duration="' +
    duration +
    '" data-track-index="' +
    track +
    '" data-volume="' +
    volume +
    '" data-media-start="' +
    offset +
    '" src="' +
    stage(file) +
    '"></audio>'
  );
}
function markup(s) {
  const attrs =
    ' class="clip shot ' +
    (s.layout || 'left') +
    '" data-start="' +
    s.start +
    '" data-duration="' +
    s.duration +
    '" data-track-index="0"';
  const label = s.blender?.anchor?.label;
  const plate = s.movie
    ? '<video id="plate-' +
      s.id +
      '" class="clip plate" data-start="' +
      s.start +
      '" data-duration="' +
      s.duration +
      '" data-track-index="1" data-media-start="' +
      (s.offset || 0) +
      '" src="' +
      s.movie +
      '" ' +
      (s.sourceVolume
        ? 'data-has-audio="true" data-volume="' + s.sourceVolume + '"'
        : 'muted') +
      ' playsinline></video>'
    : s.photo
      ? '<img class="plate" alt="" src="' + s.photo + '">'
      : '';
  const copy =
    s.layout === 'clean'
      ? ''
      : (plate ? '<div class="wash"></div>' : '') +
        '<div class="copy">' +
        (s.eyebrow ? '<div class="kicker">' + esc(s.eyebrow) + '</div>' : '') +
        '<h1>' +
        esc(s.heading) +
        '</h1>' +
        (s.subhead ? '<div class="sub">' + esc(s.subhead) + '</div>' : '') +
        '</div>';
  const pin = label
    ? '<div class="pin" data-layout-allow-overflow><div class="tag" data-layout-allow-overflow>' +
      esc(label) +
      '</div></div>'
    : '';
  return (
    (s.movie ? plate : '') +
    '<section id="shot-' +
    s.id +
    '"' +
    attrs +
    (s.movie ? ' style="background:transparent"' : '') +
    '>' +
    (s.photo ? plate : '') +
    (s.graphic || s.glb ? '<canvas class="surface"></canvas>' : '') +
    copy +
    pin +
    '</section>'
  );
}
export async function build(o = {}) {
  const { p, design, signature, deps } = project();
  guardGenerated();
  if (p.scenes.some((s) => s.blender)) blenderPath();
  const plan = voicePlan(p, o);
  const files = await voices(plan, o);
  const timeline = schedule(p, files);
  const { scenes, total, frames, fps, size, effects, music } = timeline;
  const tags = [];
  write('video/media/gsap.min.js', read(vendor('gsap/dist/gsap.min.js')));
  const model = scenes.some((s) => s.glb);
  if (model) buildThree();
  for (const s of scenes) {
    if (s.blender) {
      const b = shot(s, timeline, deps);
      s.movie = stage(b.movie);
      if (s.blender.anchor) s.track = b.track;
    } else if (s.clip) s.movie = stage(s.clip);
    if (s.image) s.photo = stage(s.image);
    if (s.glb) s.glb = stage(s.glb);
    tags.push(markup(s));
    if (s.speech)
      tags.push(audio('vo-' + s.id, s.speech, s.start, s.voiceSeconds, 2));
  }
  if (music)
    tags.push(
      audio(
        'music',
        music.file,
        0,
        music.duration,
        3,
        music.volume ?? 0.16,
        music.offset ?? 0,
      ),
    );
  effects.forEach((e, i) =>
    tags.push(
      audio('fx-' + i, e.file, e.start, e.duration, 4 + i, e.volume ?? 0.6),
    ),
  );
  const renderScenes = scenes.map(
    ({ id, glb, start, duration, track, graphic }) => ({
      id,
      glb,
      start,
      duration,
      track,
      graphic,
    }),
  );
  const tokens = {
    ...styles[p.style],
    width: size[0],
    height: size[1],
    fps,
    total,
    title: esc(p.title),
    body: tags.join('\n'),
    modelScript: model ? '<script src="media/three.min.js"></script>' : '',
    scenes: safeJS(renderScenes),
  };
  for (const s of scenes) {
    tokens['start:' + s.id] = s.start;
    tokens['duration:' + s.id] = s.duration;
  }
  const html = design.replace(/{{([^{}]+)}}/g, (_, k) =>
    Object.hasOwn(tokens, k) ? tokens[k] : fail('Unknown field ' + k),
  );
  check(
    project().signature === signature,
    'Project changed during build. Recheck and rebuild.',
  );
  guardGenerated();
  write('video/index.html', html);
  const summary = {
    signature,
    html: digest('video/index.html'),
    title: p.title,
    profile: plan.report.selected,
    fps,
    total,
    frames,
    size,
    hasAudio: !!(
      music ||
      effects.length ||
      scenes.some((s) => s.speech || s.sourceVolume)
    ),
    shots: scenes.map(
      ({
        id,
        start,
        duration,
        frames,
        frame,
        heading,
        voiceSeconds,
        blender,
        clip,
        glb,
      }) => ({
        id,
        heading,
        start,
        duration,
        frame,
        frames,
        voiceSeconds,
        engine: blender
          ? 'blender'
          : glb
            ? 'three'
            : clip
              ? 'footage'
              : 'hyperframes',
      }),
    ),
  };
  write('.studio/build.json', summary);
  write('review/timeline.json', summary);
  write('review/captions.srt', captions(scenes));
  console.log(
    'Built ' +
      size.join('×') +
      ' · ' +
      fps +
      ' fps · ' +
      frames +
      ' frames · ' +
      total +
      ' s · ' +
      summary.profile.provider,
  );
  return summary;
}
export function current() {
  check(
    fs.existsSync('.studio/build.json') && fs.existsSync('video/index.html'),
    'Run build first.',
  );
  const b = json('.studio/build.json');
  guardGenerated();
  check(
    project().signature === b.signature,
    'Source changed since build. Run build again.',
  );
  return b;
}
