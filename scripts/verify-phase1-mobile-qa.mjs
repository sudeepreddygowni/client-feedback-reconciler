import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ARTIFACT_DIR = '/Users/krishnachaitanya/.gemini/antigravity/brain/10cb08ee-4ac3-4946-ad20-9a9bfb000a52';

const chromeProcess = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new',
  '--remote-debugging-port=9223',
  '--no-first-run',
  '--disable-extensions',
  '--user-data-dir=/tmp/chrome-phase1-qa-' + Date.now(),
  'http://localhost:3000'
]);

await new Promise(r => setTimeout(r, 2000));

const listRes = await fetch('http://127.0.0.1:9223/json/list');
const pages = await listRes.json();
const targetPage = pages.find(p => p.url.includes('localhost') || p.type === 'page') || pages[0];

console.log('Connected to Chrome CDP:', targetPage.webSocketDebuggerUrl);
const ws = new WebSocket(targetPage.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);

let reqId = 1;
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const curId = reqId++;
    const timer = setTimeout(() => {
      ws.removeEventListener('message', handler);
      reject(new Error(`CDP command timed out: ${method}`));
    }, 15000);

    const handler = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id === curId) {
        clearTimeout(timer);
        ws.removeEventListener('message', handler);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id: curId, method, params }));
  });
}

async function evalCode(expression) {
  const res = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  return res.result?.value;
}

async function capture(name, selectorToScroll = null) {
  if (selectorToScroll) {
    await evalCode(`
      const el = document.querySelector("${selectorToScroll}");
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
    `);
    await new Promise(r => setTimeout(r, 300));
  }
  const screenshot = await send('Page.captureScreenshot', { format: 'png' });
  const outPath = path.join(ARTIFACT_DIR, `${name}.png`);
  fs.writeFileSync(outPath, Buffer.from(screenshot.data, 'base64'));
  console.log(`Saved screenshot: ${name}.png`);
  return outPath;
}

async function setViewport(width, height, isMobile = false) {
  await send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 2,
    mobile: isMobile,
  });
  await new Promise(r => setTimeout(r, 400));
}

const VIEWPORTS = [
  { width: 360, height: 800, name: 'phone_360', mobile: true },
  { width: 375, height: 812, name: 'phone_375', mobile: true },
  { width: 390, height: 844, name: 'phone_390', mobile: true },
  { width: 412, height: 915, name: 'phone_412', mobile: true },
  { width: 430, height: 932, name: 'phone_430', mobile: true },
  { width: 768, height: 1024, name: 'tablet_768', mobile: true },
  { width: 820, height: 1180, name: 'tablet_820', mobile: true },
  { width: 1024, height: 768, name: 'desktop_1024', mobile: false },
  { width: 1180, height: 820, name: 'desktop_1180', mobile: false },
  { width: 1440, height: 900, name: 'desktop_1440', mobile: false },
];

const results = [];

try {
  await send('Page.enable');
  await send('DOM.enable');
  await send('Runtime.enable');

  console.log('Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 2000));

  for (const vp of VIEWPORTS) {
    console.log(`\n--- Testing Viewport: ${vp.name} (${vp.width}x${vp.height}) ---`);
    await setViewport(vp.width, vp.height, vp.mobile);
    await evalCode('window.scrollTo(0, 0);');
    await new Promise(r => setTimeout(r, 300));

    // 1. Check Horizontal Overflow
    const overflow = await evalCode(`document.documentElement.scrollWidth > window.innerWidth`);
    const scrollWidth = await evalCode(`document.documentElement.scrollWidth`);
    const innerWidth = await evalCode(`window.innerWidth`);
    console.log(`ScrollWidth: ${scrollWidth}px, InnerWidth: ${innerWidth}px -> Overflow: ${overflow ? 'FAIL' : 'PASS'}`);

    // 2. Check Navbar Bounds
    const navbarBounds = await evalCode(`
      (() => {
        const h = document.querySelector('header nav');
        if (!h) return null;
        const rect = h.getBoundingClientRect();
        return {
          left: rect.left,
          right: rect.right,
          width: rect.width,
          fitsViewport: rect.right <= window.innerWidth && rect.left >= 0
        };
      })()
    `);
    console.log('Navbar bounds:', navbarBounds);

    // 3. Check Menu Trigger Bounds
    const menuToggleBounds = await evalCode(`
      (() => {
        const btn = document.querySelector('.sm-toggle');
        if (!btn) return null;
        const rect = btn.getBoundingClientRect();
        return {
          left: rect.left,
          right: rect.right,
          fitsViewport: rect.right <= window.innerWidth && rect.left >= 0,
          touchHeight: rect.height
        };
      })()
    `);
    console.log('Menu trigger bounds:', menuToggleBounds);

    results.push({
      viewport: vp.name,
      dimensions: `${vp.width}x${vp.height}`,
      overflowPass: !overflow,
      navbarFits: navbarBounds?.fitsViewport ?? false,
      menuFits: menuToggleBounds?.fitsViewport ?? false,
    });
  }

  // Deep dive tests on phone_390 (Mobile baseline) and phone_360 (Narrowest)
  console.log('\n=== DEEP DIVE INTERACTION TESTS (phone_390) ===');
  await setViewport(390, 844, true);

  // Capture Header
  await evalCode('window.scrollTo(0, 0);');
  await capture('phase1_phone_390_navbar_clean');

  // Open Staggered Menu
  console.log('Opening Staggered Menu...');
  await evalCode(`document.querySelector('.sm-toggle')?.click();`);
  await new Promise(r => setTimeout(r, 600));
  const menuScrollLock = await evalCode(`document.body.style.overflow === 'hidden'`);
  const menuPanelBounds = await evalCode(`
    (() => {
      const p = document.querySelector('.staggered-menu-panel');
      if (!p) return null;
      const rect = p.getBoundingClientRect();
      return {
        right: rect.right,
        width: rect.width,
        fits: rect.right <= window.innerWidth
      };
    })()
  `);
  console.log('Menu scroll lock active:', menuScrollLock);
  console.log('Menu panel bounds:', menuPanelBounds);
  await capture('phase1_phone_390_menu_open');

  // Close Staggered Menu
  console.log('Closing Staggered Menu...');
  await evalCode(`document.querySelector('.sm-toggle')?.click();`);
  await new Promise(r => setTimeout(r, 500));
  const menuClosedScrollLock = await evalCode(`document.body.style.overflow`);
  console.log('Body scroll after menu close:', menuClosedScrollLock || 'normal');

  // Scroll to workspace
  console.log('Scrolling to workspace...');
  await evalCode(`document.querySelector('#workspace')?.scrollIntoView({ behavior: 'instant', block: 'start' });`);
  await new Promise(r => setTimeout(r, 400));
  await capture('phase1_phone_390_workspace_toolbar');

  // Open Model Registry Modal
  console.log('Opening Model Registry...');
  await evalCode(`document.querySelector('#model-selector-trigger')?.click();`);
  await new Promise(r => setTimeout(r, 500));
  const registryScrollLock = await evalCode(`document.body.style.overflow === 'hidden'`);
  const registryBounds = await evalCode(`
    (() => {
      const reg = document.querySelector('#model-selector-listbox');
      if (!reg) return null;
      const rect = reg.getBoundingClientRect();
      return {
        left: rect.left,
        right: rect.right,
        width: rect.width,
        fits: rect.right <= window.innerWidth && rect.left >= 0
      };
    })()
  `);
  console.log('Model registry scroll lock:', registryScrollLock);
  console.log('Model registry bounds:', registryBounds);
  await capture('phase1_phone_390_model_registry_open');

  // Close Model Registry Modal via explicit X button
  console.log('Closing Model Registry via close button...');
  await evalCode(`
    const closeBtn = document.querySelector('#model-selector-listbox button[aria-label="Close Gemini Model Registry"]');
    if (closeBtn) closeBtn.click();
    else document.querySelector('#model-selector-trigger')?.click();
  `);
  await new Promise(r => setTimeout(r, 400));

  // Open Telemetry Modal
  console.log('Opening Telemetry Dialog...');
  await evalCode(`document.querySelector('#telemetry-trigger')?.click();`);
  await new Promise(r => setTimeout(r, 500));
  const telemetryScrollLock = await evalCode(`document.body.style.overflow === 'hidden'`);
  const telemetryBounds = await evalCode(`
    (() => {
      const tel = document.querySelector('#telemetry-popover');
      if (!tel) return null;
      const rect = tel.getBoundingClientRect();
      return {
        left: rect.left,
        right: rect.right,
        width: rect.width,
        fits: rect.right <= window.innerWidth && rect.left >= 0
      };
    })()
  `);
  console.log('Telemetry scroll lock:', telemetryScrollLock);
  console.log('Telemetry bounds:', telemetryBounds);
  await capture('phase1_phone_390_telemetry_dialog_open');

  // Close Telemetry Dialog
  console.log('Closing Telemetry Dialog...');
  await evalCode(`document.querySelector('button[aria-label="Close telemetry dialog"]')?.click();`);
  await new Promise(r => setTimeout(r, 400));

  // Test on narrowest 360px viewport
  console.log('\n=== TESTING ON NARROWEST 360px (Redmi A2) ===');
  await setViewport(360, 800, true);
  await evalCode('window.scrollTo(0, 0);');
  await capture('phase1_phone_360_header');
  await evalCode(`document.querySelector('#workspace')?.scrollIntoView({ behavior: 'instant', block: 'start' });`);
  await capture('phase1_phone_360_workspace');

  // Open Model Registry on 360px
  await evalCode(`document.querySelector('#model-selector-trigger')?.click();`);
  await new Promise(r => setTimeout(r, 500));
  const reg360Bounds = await evalCode(`
    (() => {
      const reg = document.querySelector('#model-selector-listbox');
      if (!reg) return null;
      const rect = reg.getBoundingClientRect();
      return {
        left: rect.left,
        right: rect.right,
        fits: rect.right <= window.innerWidth && rect.left >= 0
      };
    })()
  `);
  console.log('Model registry on 360px bounds:', reg360Bounds);
  await capture('phase1_phone_360_model_registry');
  await evalCode(`
    const closeBtn = document.querySelector('#model-selector-listbox button[aria-label="Close Gemini Model Registry"]');
    if (closeBtn) closeBtn.click();
  `);
  await new Promise(r => setTimeout(r, 300));

  // Test Tablet (768px) and Desktop (1440px)
  console.log('\n=== TESTING TABLET (768px) & DESKTOP REGRESSION (1440px) ===');
  await setViewport(768, 1024, true);
  await evalCode('window.scrollTo(0, 0);');
  await capture('phase1_tablet_768_navbar');
  await evalCode(`document.querySelector('#workspace')?.scrollIntoView({ behavior: 'instant', block: 'start' });`);
  await capture('phase1_tablet_768_workspace');

  await setViewport(1440, 900, false);
  await evalCode('window.scrollTo(0, 0);');
  await capture('phase1_desktop_1440_workstation_verified');
  await evalCode(`document.querySelector('#workspace')?.scrollIntoView({ behavior: 'instant', block: 'start' });`);
  await capture('phase1_desktop_1440_workspace_toolbar');

  console.log('\n=============================================');
  console.log('SUMMARY MATRIX:');
  console.table(results);
  console.log('=============================================');

} catch (err) {
  console.error('QA Script Error:', err);
} finally {
  ws.close();
  chromeProcess.kill();
  process.exit(0);
}
