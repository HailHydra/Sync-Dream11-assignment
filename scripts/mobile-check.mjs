import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const baseUrl = process.env.SYNC_CHECK_URL || 'http://127.0.0.1:5173';
const profile = await mkdtemp(join(tmpdir(), 'sync-mobile-check-'));
const port = 39221 + Math.floor(Math.random() * 1000);
const browser = spawn(chrome, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank',
], { stdio: 'ignore', windowsHide: true });

const wait = ms => new Promise(done => setTimeout(done, ms));
let socket;
let nextId = 0;
const pending = new Map();

async function command(method, params = {}) {
  const id = ++nextId;
  const result = new Promise((resolveResult, rejectResult) => pending.set(id, { resolveResult, rejectResult }));
  socket.send(JSON.stringify({ id, method, params }));
  return result;
}

async function evaluate(expression) {
  const result = await command('Runtime.evaluate', { expression, returnByValue: true });
  return result.result.value;
}

try {
  let target;
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      target = tabs.find(tab => tab.type === 'page');
      if (target) break;
    } catch { /* Chrome is starting */ }
    await wait(250);
  }
  if (!target) throw new Error('Chrome did not start.');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const task = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) task.rejectResult(new Error(message.error.message));
    else task.resolveResult(message.result);
  });
  await new Promise((done, fail) => { socket.addEventListener('open', done, { once: true }); socket.addEventListener('error', fail, { once: true }); });
  await command('Page.enable');
  await command('Runtime.enable');
  for (const width of [280, 320, 375, 430]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height: 812, deviceScaleFactor: 1, mobile: true });
    await command('Page.navigate', { url: `${baseUrl}/` });
    await wait(600);
    await evaluate('localStorage.clear()');
    await command('Page.navigate', { url: `${baseUrl}/` });
    await wait(600);
    const authScreen = await evaluate('({ width:innerWidth, scrollWidth:document.documentElement.scrollWidth, demoBtn:!!document.querySelector(".sp-demo-cta"), signInBtn:!!document.querySelector(".sp-signin-cta") })');
    if (authScreen.demoBtn) {
      await evaluate('document.querySelector(".sp-demo-cta").click()');
      await wait(300);
    }
    const before = await evaluate('({ width:innerWidth, scrollWidth:document.documentElement.scrollWidth, cards:document.querySelectorAll(".sp-match-featured").length })');
    const homeShot = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(resolve(`dist/mobile-home-${width}.png`), Buffer.from(homeShot.data, 'base64'));
    await evaluate('[...document.querySelectorAll(".sp-mobile-nav button")].find(button => button.textContent.includes("Sports")).click()');
    await wait(250);
    const after = await evaluate('({ heading:document.querySelector(".sp-welcome h1")?.textContent, sportTiles:document.querySelectorAll(".sp-sports-grid button").length, scrollWidth:document.documentElement.scrollWidth, active:document.querySelector(".sp-mobile-nav button.active")?.textContent })');
    const screenshot = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(resolve(`dist/mobile-sports-${width}.png`), Buffer.from(screenshot.data, 'base64'));
    await evaluate('document.querySelector(".sp-sports-grid button").click()');
    await wait(200);
    const filteredSport = await evaluate('({ heading:document.querySelector(".sp-welcome h1")?.textContent, fixtures:document.querySelectorAll(".sp-fixture-list .sp-match-card").length, scrollWidth:document.documentElement.scrollWidth })');
    await command('Page.navigate', { url: `${baseUrl}/?match=fixture-1` });
    await wait(600);
    const detail = await evaluate('({ heading:document.querySelector(".sp-detail h1")?.textContent, scrollWidth:document.documentElement.scrollWidth, connectPanel:!!document.querySelector(".stream-panel"), roomPanel:!!document.querySelector(".room-panel") })');
    const detailShot = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(resolve(`dist/mobile-detail-${width}.png`), Buffer.from(detailShot.data, 'base64'));
    await evaluate('[...document.querySelectorAll(".room-entry-actions button")].find(button => button.textContent.includes("Create a room")).click()');
    await wait(350);
    const joinedRoom = await evaluate('({ code:document.querySelector(".room-live-top")?.textContent, scrollWidth:document.documentElement.scrollWidth, invite:document.querySelector(".room-invite input")?.value, chat:!!document.querySelector(".room-chat form") })');
    await command('Page.navigate', { url: `${baseUrl}/?signup=1` });
    await wait(600);
    await evaluate('document.querySelector(".primary-cta").click()');
    await wait(200);
    const profile = await evaluate('({ heading:document.querySelector(".signup-details h1")?.textContent, scrollWidth:document.documentElement.scrollWidth, nameField:!!document.querySelector("#signup-name") })');
    const profileShot = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
    await writeFile(resolve(`dist/mobile-profile-${width}.png`), Buffer.from(profileShot.data, 'base64'));
    if ([authScreen.scrollWidth, before.scrollWidth, after.scrollWidth, filteredSport.scrollWidth, detail.scrollWidth, joinedRoom.scrollWidth, profile.scrollWidth].some(value => value > width)) throw new Error(`Horizontal overflow at ${width}px.`);
    if (!authScreen.demoBtn || !authScreen.signInBtn || after.sportTiles !== 15 || filteredSport.fixtures < 1 || !detail.connectPanel || !detail.roomPanel || !joinedRoom.invite || !joinedRoom.chat || !profile.nameField) throw new Error(`A mobile screen did not render at ${width}px.`);
    console.log(JSON.stringify({ width, authScreen, before, after, filteredSport, detail, joinedRoom, profile }));
  }
} finally {
  socket?.close();
  browser.kill();
  if (resolve(profile).startsWith(resolve(tmpdir()) + '\\') && profile.includes('sync-mobile-check-')) await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
