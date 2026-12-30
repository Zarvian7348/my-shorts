#!/usr/bin/env node
// Look at frames without rendering the video: one browser, all frames at once, tiled into one PNG (8 frames in about 6 s).
//
//   stills.cjs <slug> OUT.png 20 80 150 …                    frames of an episode (run build_episode.py first)
//   stills.cjs --lineup OUT.png '10|{"bg":"gym",…}' …        frame|props for RigLineup: check characters, props and sets
//   options: --scale 0.5   --cols 4   --reuse (skip bundling: only if no code or audio changed since the last run)
const path = require('path');
const fs = require('fs');
const {execFileSync} = require('child_process');

const R = path.resolve(__dirname, '../../../../remotion');
const {renderStill, selectComposition, openBrowser} = require(path.join(R, 'node_modules/@remotion/renderer'));

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i < 0 ? fallback : args.splice(i, 2)[1];
};
const flag = (name) => {
  const i = args.indexOf(name);
  return i >= 0 && !!args.splice(i, 1);
};
const scale = Number(opt('--scale', 0.5));
const cols = Number(opt('--cols', 4));
const reuse = flag('--reuse');
const lineup = flag('--lineup');
const slug = lineup ? null : args.shift();
const out = path.resolve(args.shift());
process.chdir(R); // so Remotion reuses its own browser instead of downloading one into the current folder

(async () => {
  // its own folders, so it can run while render_episode.sh is working
  const pub = `${R}/out/stills-pub`;
  const serveUrl = `${R}/out/stills-bundle-${slug ?? 'lineup'}`;
  if (!reuse || !fs.existsSync(serveUrl)) {
    fs.rmSync(pub, {recursive: true, force: true});
    fs.cpSync(`${R}/public/fonts`, `${pub}/fonts`, {recursive: true});
    if (slug) fs.cpSync(`${R}/public/${slug}`, `${pub}/${slug}`, {recursive: true});
    execFileSync('npx', ['remotion', 'bundle', `--out-dir=${serveUrl}`, `--public-dir=${pub}`, '--log=error'], {cwd: R, stdio: ['ignore', 'ignore', 'inherit']});
  }
  const id = lineup ? 'RigLineup' : 'CartoonCliffhanger';
  const episode = slug && JSON.parse(fs.readFileSync(`${R}/../shorts/${slug}/episode.json`));
  const jobs = args.map((a, i) => ({
    file: `${R}/out/still-${process.pid}-${i}.png`,
    frame: parseInt(a, 10),
    inputProps: lineup ? JSON.parse(a.slice(a.indexOf('|') + 1)) : episode,
  }));
  const browser = await openBrowser('chrome', {logLevel: 'error'});
  const queue = [...jobs];
  const work = async () => {
    for (let j = queue.shift(); j; j = queue.shift()) {
      const composition = await selectComposition({serveUrl, id, inputProps: j.inputProps, puppeteerInstance: browser, logLevel: 'error'});
      await renderStill({composition, serveUrl, output: j.file, frame: j.frame, inputProps: j.inputProps, scale, puppeteerInstance: browser, logLevel: 'error', overwrite: true});
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  await browser.close({silent: true});
  const [w, h] = [Math.round(1080 * scale), Math.round(1920 * scale)];
  const layout = jobs.map((_, k) => `${(k % cols) * w}_${Math.floor(k / cols) * h}`).join('|');
  const tile = jobs.length === 1 ? 'null' : `xstack=inputs=${jobs.length}:fill=black:layout=${layout}`;
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...jobs.flatMap((j) => ['-i', j.file]), '-filter_complex', tile, out]);
  jobs.forEach((j) => fs.unlinkSync(j.file));
  console.log(`${out}: ${jobs.length} frames at ${w}x${h}`);
})().catch((e) => {
  console.error(e.message ?? e);
  process.exit(1);
});
