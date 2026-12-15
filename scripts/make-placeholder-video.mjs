// 產生佔位示範影片（3 秒、H.264 mp4）。用 Edge 的 MediaRecorder 錄 canvas，省去安裝 ffmpeg。
// 用法：node scripts/make-placeholder-video.mjs public/videos/placeholder.mp4
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';

const output = process.argv[2] ?? 'public/videos/placeholder.mp4';

const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage();
const base64 = await page.evaluate(async () => {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 270;
  const ctx = canvas.getContext('2d');
  const mimeType = 'video/mp4;codecs=avc1';
  if (!MediaRecorder.isTypeSupported(mimeType)) throw new Error('瀏覽器不支援 H.264 錄影');

  const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType });
  const chunks = [];
  recorder.ondataavailable = (e) => chunks.push(e.data);
  const stopped = new Promise((resolve) => (recorder.onstop = resolve));

  const start = performance.now();
  const draw = () => {
    const t = (performance.now() - start) / 1000;
    ctx.fillStyle = '#e8eef2';
    ctx.fillRect(0, 0, 480, 270);
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(240 + Math.cos(t * 2 * Math.PI) * 60, 150 + Math.sin(t * 2 * Math.PI) * 30, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#34495e';
    ctx.font = '28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('示範影片準備中', 240, 60);
    if (recorder.state === 'recording') requestAnimationFrame(draw);
  };
  recorder.start();
  draw();
  await new Promise((r) => setTimeout(r, 3000));
  recorder.stop();
  await stopped;

  const buffer = await new Blob(chunks).arrayBuffer();
  let binary = '';
  for (const byte of new Uint8Array(buffer)) binary += String.fromCharCode(byte);
  return btoa(binary);
});
await browser.close();

await mkdir(dirname(output), { recursive: true });
await writeFile(output, Buffer.from(base64, 'base64'));
console.log(`已產生 ${output}`);
