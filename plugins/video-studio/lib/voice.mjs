import fs from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import {
  clean,
  hf,
  check,
  hash,
  write,
  fail,
  length,
  encode,
} from './system.mjs';

function credential() {
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  if (key) return key;
  if (process.platform === 'darwin') {
    for (const service of [
      'video-studio.elevenlabs',
      'research-video.elevenlabs',
    ]) {
      try {
        const k = execFileSync(
          '/usr/bin/security',
          ['find-generic-password', '-s', service, '-w'],
          { env: clean, encoding: 'utf8', stdio: 'pipe' },
        ).trim();
        if (k) return k;
      } catch (e) {
        if (e.status !== 44) break;
      }
    }
  }
  fail(
    'No ElevenLabs credential. Use a process-only ELEVENLABS_API_KEY' +
      (process.platform === 'darwin' ? ' or a scoped Keychain item.' : '.'),
  );
}
export function profile(p, o = {}) {
  const v = p.voice || {},
    provider = o.provider ?? v.provider ?? 'kokoro';
  check(
    ['kokoro', 'elevenlabs'].includes(provider),
    'Unsupported voice provider.',
  );
  const voice =
    o.voice ??
    (provider === v.provider ? v.voice : undefined) ??
    (provider === 'kokoro' ? 'af_heart' : '');
  check(
    typeof voice === 'string' && /^[\w-]{1,100}$/.test(voice),
    'Select a valid voice ID with --voice.',
  );
  if (provider === 'kokoro') {
    const speed = Number(o.speed ?? v.speed ?? 1);
    check(
      speed >= 0.5 && speed <= 2 && !o.model,
      'Kokoro speed must be 0.5–2. Omit --model.',
    );
    return { provider, voice, speed, model: 'kokoro-v1.0' };
  }
  const model =
    o.model ??
    (v.provider === provider ? v.model : null) ??
    'eleven_multilingual_v2';
  check(
    !o.speed && /^[\w-]{1,100}$/.test(model),
    'Use an ElevenLabs model ID and omit --speed.',
  );
  return { provider, voice, model, format: 'mp3_44100_128' };
}
export function voicePlan(p, o = {}) {
  const rows = p.scenes.filter((s) => s.narration);
  const selected = rows.length ? profile(p, o) : { provider: 'none' };
  const files = {},
    needs = new Map();
  for (const s of rows) {
    const file = '.studio/audio/' + hash([selected, s.narration]) + '.wav';
    files[s.id] = file;
    if (!fs.existsSync(file) && !needs.has(file))
      needs.set(file, { id: s.id, text: s.narration, file });
  }
  const jobs = Array.from(needs.values());
  const remote = selected.provider === 'elevenlabs';
  const report = {
    selected,
    requests: remote ? jobs.length : 0,
    characters: jobs.reduce((n, s) => n + [...s.text].length, 0),
    uncached: jobs.map((s) => s.id),
  };
  if (remote && jobs.length) {
    report.destination = 'api.elevenlabs.io';
    report.approvalCode = hash([selected, jobs]).slice(0, 20);
  }
  return { files, jobs, report, remote };
}
async function send(text, v, token, request) {
  const url =
    'https://api.elevenlabs.io/v1/text-to-speech/' +
    v.voice +
    '?output_format=' +
    v.format;
  const r = await request(url, {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(90000),
    headers: {
      'xi-api-key': token,
      'Content-Type': 'application/json',
      Accept: 'audio/mpeg',
    },
    body: JSON.stringify({ text, model_id: v.model }),
  });
  check(
    r.ok && r.headers.get('content-type')?.startsWith('audio/'),
    'ElevenLabs HTTP ' +
      r.status +
      ' or invalid audio. Check usage before retrying.',
  );
  return Buffer.from(await r.arrayBuffer());
}
export async function voices(
  plan,
  o = {},
  request = globalThis.fetch,
  getKey = credential,
) {
  const { jobs, files, report, remote } = plan;
  const v = report.selected;
  if (o.approve)
    check(
      remote &&
        o.provider === 'elevenlabs' &&
        o.approve === report.approvalCode,
      'Invalid or stale approval. Request a new voice plan.',
    );
  if (remote && jobs.length && !o.approve) {
    console.log(JSON.stringify(report, null, 2));
    fail(
      'Stopped before any external requests. Review narration and get authorization before using --provider elevenlabs --approve CODE.',
    );
  }
  for (const file of new Set(Object.values(files)))
    if (fs.existsSync(file)) length(file);
  const token = remote && jobs.length ? getKey() : null;
  for (const job of jobs) {
    console.log('Voice · ' + v.provider + ' · ' + job.id);
    const temp = fs.mkdtempSync(join(tmpdir(), 'studio-'));
    try {
      const wav = join(temp, 'voice.wav'),
        src = join(temp, remote ? 'in.mp3' : 'in.wav');
      if (remote)
        fs.writeFileSync(src, await send(job.text, v, token, request));
      else {
        const script = join(temp, 'line.txt');
        fs.writeFileSync(script, job.text);
        hf(
          [
            'tts',
            '--text-file',
            script,
            '--voice',
            v.voice,
            '--speed',
            String(v.speed),
            '--output',
            src,
            '--json',
          ],
          temp,
          true,
        );
      }
      encode('-i', src, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', wav);
      length(wav);
      write(job.file, fs.readFileSync(wav));
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
    }
  }
  return files;
}
