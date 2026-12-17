#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { executable, onPath, root, runtimePaths } from '../lib/platform.mjs';

const manifests = ['package.json', 'package-lock.json', 'requirements.txt'];
const stat = (file) => fs.lstatSync(file, { throwIfNoEntry: false });

function checkTarget({ runtime, python, windows }) {
  // Walk from the root before creating anything. On Windows lstat also
  // identifies directory junctions as symbolic links.
  const parents = [];
  for (let dir = runtime; dir !== path.dirname(dir); dir = path.dirname(dir))
    parents.unshift(dir);
  for (const dir of parents) {
    const info = stat(dir);
    if (!info) break;
    // /var and /tmp are system links on macOS, including in os.tmpdir().
    if (
      process.platform === 'darwin' &&
      dir !== runtime &&
      ['/var', '/tmp'].includes(dir)
    )
      continue;
    if (!info.isDirectory())
      throw new Error(
        'Runtime path contains a link, junction or non-directory: ' + dir,
      );
    if (
      dir === root ||
      stat(path.join(dir, 'studio.json')) ||
      stat(path.join(dir, '.git'))
    )
      throw new Error(
        'Choose a private runtime outside project folders: ' + dir,
      );
  }
  const existing = stat(runtime);
  if (!existing) return;
  if (!windows && existing.uid !== process.getuid())
    throw new Error('Choose a runtime directory owned by this user.');
  const marker = stat(path.join(runtime, '.video-studio'));
  if (!marker && fs.readdirSync(runtime).length)
    throw new Error('Refusing to replace an unrelated directory at ' + runtime);
  for (const name of ['.video-studio', ...manifests]) {
    const info = stat(path.join(runtime, name));
    if (info && (!info.isFile() || info.nlink !== 1))
      throw new Error('Unsafe runtime file: ' + name);
  }
  const folders = [
    'node_modules',
    '.venv',
    path.dirname(python),
    'cache',
    'settings',
  ];
  if (windows) folders.push('.venv/Lib', '.venv/Lib/site-packages');
  for (const name of folders) {
    const dir = path.resolve(runtime, name);
    const info = stat(dir);
    if (info && !info.isDirectory())
      throw new Error('Unsafe runtime directory: ' + dir);
  }
  // uv creates a symlink to the interpreter on macOS.
  if (windows && stat(python)?.isSymbolicLink())
    throw new Error('Unsafe Python executable: ' + python);
}

function makePrivate({ runtime, windows, clean }) {
  fs.mkdirSync(runtime, { recursive: true, mode: 0o700 });
  if (!windows) return fs.chmodSync(runtime, 0o700);
  // Windows ignores POSIX modes. Give only this user inheritable access.
  // Pass the directory as data, including any PowerShell metacharacters.
  const powershell = path.join(
    clean.SystemRoot,
    'System32/WindowsPowerShell/v1.0/powershell.exe',
  );
  execFileSync(
    powershell,
    [
      '-NoProfile',
      '-NonInteractive',
      '-Command',
      `
    $ErrorActionPreference = 'Stop'
    $user = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
    $acl = [System.Security.AccessControl.DirectorySecurity]::new()
    $acl.SetAccessRuleProtection($true, $false)
    $acl.AddAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new(
      $user, 'FullControl', 'ContainerInherit, ObjectInherit', 'None', 'Allow'))
    [System.IO.Directory]::SetAccessControl($env:VIDEO_STUDIO_HOME, $acl)
    $actual = [System.IO.Directory]::GetAccessControl($env:VIDEO_STUDIO_HOME)
    if (-not $actual.AreAccessRulesProtected) { throw 'Cannot secure the runtime directory.' }
  `,
    ],
    {
      env: { ...clean, VIDEO_STUDIO_HOME: runtime },
      stdio: 'inherit',
    },
  );
}

function npmCommand(paths) {
  if (!paths.windows) {
    const npm = onPath(paths, 'npm');
    if (npm) return [npm];
  } else {
    // npm.cmd cannot be launched by execFile. Use Node's bundled JS entry.
    for (const dir of [path.dirname(process.execPath), ...paths.bins]) {
      const cli = path.join(dir, 'node_modules/npm/bin/npm-cli.js');
      if (fs.statSync(cli, { throwIfNoEntry: false })?.isFile())
        return [process.execPath, cli];
    }
  }
  throw new Error('Missing npm. Install Node.js with npm and add it to PATH.');
}

function setup() {
  process.umask(0o077);
  const [major, minor] = process.versions.node.split('.').map(Number);
  if (major < 22 || (major === 22 && minor < 19))
    throw new Error('Install Node.js 22.19 or newer.');
  const paths = runtimePaths();
  const { runtime, python, clean } = paths;
  checkTarget(paths);
  const npm = npmCommand(paths);
  const uv = onPath(paths, 'uv');
  if (!uv) throw new Error('Missing uv. Install uv and add it to PATH.');
  const run = ([cmd, ...args], cwd = root) =>
    execFileSync(cmd, args, { cwd, env: clean, stdio: 'inherit' });
  run([...npm, '--version']);
  run([uv, '--version']);

  makePrivate(paths);
  const marker = path.join(runtime, '.video-studio');
  if (!stat(marker)) fs.writeFileSync(marker, '', { flag: 'wx' });
  for (const name of manifests)
    fs.copyFileSync(path.join(root, 'runtime', name), path.join(runtime, name));
  run([...npm, 'ci', '--ignore-scripts', '--no-fund', '--no-audit'], runtime);
  if (!executable(python))
    run([uv, 'venv', '--python', '3.12', '.venv'], runtime);
  run(
    [
      uv,
      'pip',
      'install',
      '--only-binary',
      ':all:',
      '--python',
      python,
      '-r',
      'requirements.txt',
    ],
    runtime,
  );
  if (process.platform === 'darwin' && process.arch === 'arm64') {
    const probe = path.join(
      runtime,
      'node_modules/@ffprobe-installer/darwin-arm64/ffprobe',
    );
    if (fs.existsSync(probe)) fs.chmodSync(probe, 0o700);
  }
  console.log('Runtime ready at ' + runtime);
  console.log('Run node "' + path.join(root, 'bin/studio.mjs') + '" doctor');
}

try {
  setup();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
