import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const validModes = new Set(['all', 'backend', 'frontend']);
const mode = process.argv[2] ?? 'all';

if (!validModes.has(mode)) {
  console.error(`Mode tidak dikenal: ${mode}`);
  process.exit(1);
}

const isWindows = process.platform === 'win32';
const currentFile = fileURLToPath(import.meta.url);
const rootDir = path.resolve(path.dirname(currentFile), '..');
const backendDir = path.join(rootDir, 'backend');
const frontendDir = path.join(rootDir, 'frontend');
const frontendRunner = isWindows ? 'cmd.exe' : 'npm';
const frontendRunnerArgs = isWindows
  ? ['/d', '/s', '/c', 'npm run dev']
  : ['run', 'dev'];

const backendPythonCandidates = isWindows
  ? [
      path.join(backendDir, '.venv', 'Scripts', 'python.exe'),
      'py',
      'python',
    ]
  : [path.join(backendDir, '.venv', 'bin', 'python'), 'python3', 'python'];

const children = new Map();
let shuttingDown = false;
let resolvedExitCode = 0;

function formatPrefix(label) {
  return `[${label}]`;
}

function pipeOutput(stream, label, target) {
  if (!stream) {
    return;
  }

  let buffer = '';

  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      target.write(`${formatPrefix(label)} ${line}\n`);
    }
  });

  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`${formatPrefix(label)} ${buffer}\n`);
    }
  });
}

function resolveBackendCommand() {
  const venvPython = backendPythonCandidates[0];

  if (fs.existsSync(venvPython)) {
    return venvPython;
  }

  console.warn(
    `${formatPrefix('backend')} Virtual environment tidak ditemukan, mencoba Python dari PATH.`,
  );

  return backendPythonCandidates[1];
}

function startProcess(label, command, args, cwd) {
  const child = spawn(command, args, {
    cwd,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  children.set(label, child);
  pipeOutput(child.stdout, label, process.stdout);
  pipeOutput(child.stderr, label, process.stderr);

  child.on('error', (error) => {
    console.error(
      `${formatPrefix(label)} Gagal menjalankan proses: ${error.message}`,
    );
    if (!shuttingDown) {
      resolvedExitCode = 1;
      shutdown();
    }
  });

  child.on('exit', (code, signal) => {
    children.delete(label);

    if (!shuttingDown) {
      if (signal) {
        console.log(
          `${formatPrefix(label)} Proses berhenti karena sinyal ${signal}. Menutup proses lain.`,
        );
      } else {
        console.log(
          `${formatPrefix(label)} Proses selesai dengan kode ${code ?? 0}. Menutup proses lain.`,
        );
      }

      resolvedExitCode = code ?? 0;
      shutdown();
      return;
    }

    if (children.size === 0) {
      process.exit(resolvedExitCode);
    }
  });
}

function killProcessTree(child) {
  if (!child || child.killed) {
    return;
  }

  if (isWindows) {
    const killer = spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], {
      stdio: 'ignore',
    });

    killer.on('exit', () => {
      if (children.size === 0) {
        process.exit(resolvedExitCode);
      }
    });

    return;
  }

  child.kill('SIGTERM');
}

function shutdown() {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;

  for (const child of children.values()) {
    killProcessTree(child);
  }

  if (children.size === 0) {
    process.exit(resolvedExitCode);
  }
}

process.on('SIGINT', () => {
  resolvedExitCode = 0;
  shutdown();
});

process.on('SIGTERM', () => {
  resolvedExitCode = 0;
  shutdown();
});

if (mode === 'all' || mode === 'backend') {
  const backendCommand = resolveBackendCommand();
  startProcess(
    'backend',
    backendCommand,
    ['-m', 'uvicorn', 'app.main:app', '--reload'],
    backendDir,
  );
}

if (mode === 'all' || mode === 'frontend') {
  startProcess('frontend', frontendRunner, frontendRunnerArgs, frontendDir);
}

if (children.size === 0) {
  console.error('Tidak ada proses yang dijalankan.');
  process.exit(1);
}
