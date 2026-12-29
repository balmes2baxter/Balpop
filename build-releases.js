// Builds clean portal-specific ZIP packages for Poki, CrazyGames, and Standalone (itch.io / Web)
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = __dirname;
const OUT_DIR = path.join(ROOT, 'releases');
const TMP_DIR = path.join(OUT_DIR, '_staging');

const TARGETS = [
  {
    name: 'balpop-poki',
    sdkTag: '<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>'
  },
  {
    name: 'balpop-crazygames',
    sdkTag: '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>'
  },
  {
    name: 'balpop-standalone',
    sdkTag: ''
  }
];

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const rawHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

for (const target of TARGETS) {
  const stage = path.join(TMP_DIR, target.name);
  fs.rmSync(stage, { recursive: true, force: true });
  fs.mkdirSync(stage, { recursive: true });

  // Swap SDK script tag cleanly per portal
  const replacedHtml = rawHtml.replace(
    /[ \t]*<script src="https:\/\/sdk\.crazygames\.com\/crazygames-sdk-v3\.js"><\/script>\r?\n?/,
    target.sdkTag ? `  ${target.sdkTag}\n` : ''
  );
  fs.writeFileSync(path.join(stage, 'index.html'), replacedHtml, 'utf8');
  fs.copyFileSync(path.join(ROOT, 'manifest.webmanifest'), path.join(stage, 'manifest.webmanifest'));
  copyDir(path.join(ROOT, 'css'), path.join(stage, 'css'));
  copyDir(path.join(ROOT, 'js'), path.join(stage, 'js'));

  const zipPath = path.join(OUT_DIR, `${target.name}.zip`);
  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);

  execSync(
    `powershell -NoProfile -Command "Compress-Archive -Path '${stage}\\*' -DestinationPath '${zipPath}' -Force"`,
    { stdio: 'inherit' }
  );
  const kb = (fs.statSync(zipPath).size / 1024).toFixed(1);
  console.log(`BUILT: releases/${target.name}.zip (${kb} KB)`);
}

fs.rmSync(TMP_DIR, { recursive: true, force: true });
