#!/usr/bin/env node
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import {
  R,
  write,
  check,
  hf,
  doctor,
  fail,
  folders,
  lock,
  probe,
  dir,
} from '../lib/system.mjs';
import { init, project, presets, styles, sizes } from '../lib/project.mjs';
import { voicePlan } from '../lib/voice.mjs';
import { build, current } from '../lib/compose.mjs';
import { frames, render, review } from '../lib/review.mjs';
process.umask(0o077);
const usage = `Video Studio
  doctor | presets | voices | inspect MEDIA | review MOVIE
  init NEW_DIR [--preset editorial] [--style folio] [--size wide] [--fps 30]
From an initialized project
  board | plan | build | check | stills | preview | render draft|delivery
  plan and build accept --provider kokoro|elevenlabs --voice ID
  Kokoro accepts --speed NUMBER. ElevenLabs accepts --model ID.
  Only build --provider elevenlabs accepts --approve CODE after explicit consent.`;
async function main([cmd, ...args]) {
  if (!cmd || ['help', '--help', '-h'].includes(cmd)) {
    console.log(usage);
    return;
  }
  const keys =
    cmd === 'init'
      ? ['preset', 'style', 'size', 'fps']
      : ['plan', 'build'].includes(cmd)
        ? [
            'provider',
            'voice',
            'model',
            'speed',
            ...(cmd === 'build' ? ['approve'] : []),
          ]
        : [];
  const { values: o, positionals: pos } = parseArgs({
    args,
    allowPositionals: true,
    options: Object.fromEntries(keys.map((k) => [k, { type: 'string' }])),
  });
  check(
    pos.length ===
      (['init', 'render', 'review', 'inspect'].includes(cmd) ? 1 : 0),
    usage,
  );
  if (cmd === 'init') return init(pos[0], o);
  if (cmd === 'presets') {
    console.log(Object.keys(presets).join(' · '));
    console.log('Styles', Object.keys(styles));
    console.log('Sizes', sizes);
    return;
  }
  if (cmd === 'doctor') return doctor();
  if (cmd === 'voices') return hf(['tts', '--list'], R);
  if (cmd === 'inspect') {
    console.log(JSON.stringify(probe(pos[0]), null, 2));
    return;
  }
  if (cmd === 'review') return review(pos[0]);
  if (cmd === 'board' || cmd === 'plan') {
    const { p } = project();
    if (cmd === 'plan') {
      console.log(JSON.stringify(voicePlan(p, o).report, null, 2));
      return;
    }
    dir('review');
    const lines = p.scenes.map((s, i) =>
      [
        '## ' + (i + 1) + '   ' + s.id,
        s.heading || s.eyebrow || '',
        s.narration || s.caption || '',
        [
          s.blender
            ? 'Blender'
            : s.glb
              ? 'Three.js'
              : s.clip
                ? 'Footage'
                : 'HyperFrames',
          s.timing === 'fixed'
            ? s.seconds + ' seconds'
            : s.timing === 'beats'
              ? s.beats + ' beats at ' + p.bpm + ' BPM'
              : s.timing,
          s.blender?.file || s.glb || s.image || s.clip || s.graphic,
        ]
          .filter(Boolean)
          .join(' · '),
      ]
        .filter(Boolean)
        .join('\n\n'),
    );
    write(
      'review/board.md',
      '# ' + p.title + '\n\n' + lines.join('\n\n') + '\n',
    );
    console.log('review/board.md');
    return;
  }
  check(['build', 'check', 'stills', 'preview', 'render'].includes(cmd), usage);
  check(fs.existsSync('studio.json'), 'Change to a Video Studio project.');
  folders();
  if (cmd === 'build') return lock(() => build(o));
  if (cmd === 'render') return lock(() => render(pos[0]));
  current();
  if (cmd === 'check') return hf(['check'], 'video');
  if (cmd === 'stills') return frames();
  return hf(['preview', '--foreground', '--no-open'], 'video');
}
main(process.argv.slice(2)).catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
