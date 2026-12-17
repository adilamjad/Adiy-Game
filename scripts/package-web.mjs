import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = process.cwd();
const distDir = resolve(rootDir, 'dist');
const releaseDir = resolve(rootDir, 'release');
const zipPath = resolve(releaseDir, 'echo-room.zip');

if (!existsSync(resolve(distDir, 'index.html'))) {
  console.error('Missing dist/index.html. Run "npm run build" first.');
  process.exit(1);
}

mkdirSync(releaseDir, { recursive: true });
rmSync(zipPath, { force: true });

// Package dist/ contents with index.html directly at archive root (required by Poki, CrazyGames, Itch.io)
execFileSync('zip', ['-r', '-9', zipPath, '.'], {
  cwd: distDir,
  stdio: 'inherit',
});

const sizeKb = (statSync(zipPath).size / 1024).toFixed(1);
console.log(`\nPackaged portal build: ${zipPath} (${sizeKb} KB)`);
