import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ARTIFACT_DIR = '/Users/krishnachaitanya/.gemini/antigravity/brain/10cb08ee-4ac3-4946-ad20-9a9bfb000a52';

const chromeProcess = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', [
  '--headless=new',
  '--remote-debugging-port=9222',
  '--no-first-run',
  '--disable-extensions',
  '--user-data-dir=/tmp/chrome-responsive-qa-' + Date.now(),
  'http://localhost:3000'
]);

// Wait for Chrome to boot
await new Promise(r => setTimeout(r, 2000));

// Find the target page
const listRes = await fetch('http://127.0.0.1:9222/json/list');
const pages = await listRes.json();
const targetPage = pages.find(p => p.url.includes('localhost') || p.type === 'page') || pages[0];

console.log('Target page URL:', targetPage.url);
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
    await new Promise(r => setTimeout(r, 400));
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
  await new Promise(r => setTimeout(r, 500));
}

try {
  await send('Page.enable');
  await send('DOM.enable');
  await send('Runtime.enable');

  console.log('Navigating to http://localhost:3000...');
  await send('Page.navigate', { url: 'http://localhost:3000' });
  await new Promise(r => setTimeout(r, 2500));

  console.log('\n=== 1. TESTING PHONE VIEWPORTS (< 768px) ===');

  // Device 1: Redmi A2 (360 x 800)
  console.log('Testing Redmi A2 (360px)...');
  await setViewport(360, 800, true);
  await evalCode(`window.scrollTo(0, 0);`);
  await new Promise(r => setTimeout(r, 500));
  await capture('phone_360_redmi_header');

  // Check overflow on 360px
  const overflow360 = await evalCode(`document.documentElement.scrollWidth > window.innerWidth`);
  console.log(`Redmi A2 (360px) horizontal overflow: ${overflow360 ? 'DETECTED (BUG)' : 'NONE (CLEAN)'}`);

  // Scroll to workspace on 360px
  await capture('phone_360_redmi_workspace', '#workspace');

  // Device 2: iPhone SE (375 x 667)
  console.log('\nTesting iPhone SE (375px)...');
  await setViewport(375, 667, true);
  await capture('phone_375_iphonese_workspace', '#workspace');

  // Device 3: OnePlus Nord CE 3 (390 x 844)
  console.log('\nTesting OnePlus Nord CE 3 (390px)...');
  await setViewport(390, 844, true);
  await capture('phone_390_oneplus_workspace', '#workspace');

  // Device 4: Samsung Galaxy A16 (412 x 915)
  console.log('\nTesting Samsung Galaxy A16 (412px)...');
  await setViewport(412, 915, true);
  await capture('phone_412_galaxy_workspace', '#workspace');

  // Test Compact Footer on Mobile (390px)
  await capture('phone_390_compact_footer', 'footer');

  console.log('\n=== 2. RUNNING RECONCILIATION IN PHONE MODE (390px) ===');
  // Click Fixture 01
  await evalCode(`
    const fixtureBtn = Array.from(document.querySelectorAll('button')).find(b => b.getAttribute('aria-label')?.includes('SaaS') || b.textContent.includes('SaaS') || b.textContent.includes('FIXTURE 01'));
    if (fixtureBtn) fixtureBtn.click();
  `);
  await new Promise(r => setTimeout(r, 800));

  // Check that textarea has content
  const textareaVal = await evalCode(`
    const ta = document.querySelector('#rawFeedbackInput');
    ta ? ta.value.length : 0;
  `);
  console.log(`Loaded fixture feedback length: ${textareaVal} characters`);

  // Click Reconcile button
  console.log('Submitting reconciliation request on mobile...');
  await evalCode(`
    const submitBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Reconcile Feedback'));
    if (submitBtn) submitBtn.click();
  `);

  // Capture processing state
  await new Promise(r => setTimeout(r, 1200));
  await capture('phone_390_processing_state', '#workspace-loading');

  // Wait for reconciliation completion (polling results element up to 15s)
  console.log('Waiting for reconciliation stream to finalize...');
  let completed = false;
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 500));
    const hasResults = await evalCode(`Boolean(document.querySelector('#results-view'))`);
    if (hasResults) {
      completed = true;
      console.log(`Reconciliation completed in ${(i * 0.5 + 1.2).toFixed(1)}s!`);
      break;
    }
  }

  if (completed) {
    // Capture mobile results view (Summary + Priority sections)
    await capture('phone_390_results_summary', '#results-view');
    await capture('phone_390_results_conflicts', '#mobile-sec-conflicts');
    await capture('phone_390_results_requirements', '#mobile-sec-requirements');

    // Click "View Evidence" on first requirement to open EvidenceDrawer
    console.log('Opening mobile EvidenceDrawer...');
    await evalCode(`
      const viewEvBtn = document.querySelector('#mobile-sec-requirements button[aria-label*="View evidence"]');
      if (viewEvBtn) viewEvBtn.click();
    `);
    await new Promise(r => setTimeout(r, 600));
    await capture('phone_390_evidence_drawer');

    // Close EvidenceDrawer
    await evalCode(`
      const closeDrawerBtn = document.querySelector('button[aria-label="Close evidence drawer"]');
      if (closeDrawerBtn) closeDrawerBtn.click();
    `);
    await new Promise(r => setTimeout(r, 400));
  } else {
    console.error('Reconciliation did not complete within timeout');
  }

  console.log('\n=== 3. TESTING TABLET VIEWPORTS (768px – 1023px) ===');

  // iPad Air M4 Portrait (768 x 1024)
  console.log('Testing iPad Air M4 Portrait (768px)...');
  await setViewport(768, 1024, true);
  await capture('tablet_768_portrait_results', '#results-view');
  await capture('tablet_768_portrait_footer', 'footer');

  // iPad Air M4 Landscape (1024 x 768 or 1180 x 820)
  console.log('Testing iPad Air M4 Landscape (1024px)...');
  await setViewport(1024, 768, false);
  await capture('tablet_1024_landscape_results', '#results-view');

  console.log('\n=== 4. TESTING DESKTOP WORKSTATION (1440px) ===');
  console.log('Testing MacBook Air M2 (1440px)...');
  await setViewport(1440, 900, false);
  await capture('desktop_1440_workstation_results', '#results-view');
  await capture('desktop_1440_compact_footer', 'footer');

  // Test Return to Raw Input
  await evalCode(`
    const editBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Edit Raw Feedback') || b.textContent.includes('Edit Input'));
    if (editBtn) editBtn.click();
  `);
  await new Promise(r => setTimeout(r, 600));
  await capture('desktop_1440_workspace_input', '#workspace');

  console.log('\n=== ALL CROSS-DEVICE QA COMPLETED SUCCESSFULLY! ===');
} catch (err) {
  console.error('QA execution error:', err);
} finally {
  ws.close();
  chromeProcess.kill();
}
