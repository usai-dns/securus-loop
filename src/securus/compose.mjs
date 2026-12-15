// securus compose and send for cloudflare worker (puppeteer)

import { urls, compose as sel, contacts } from './selectors.mjs';
import { humanDelay, fillField, safeGoto, absorbNavigation, launchMessaging, inAppNav, log } from './helpers.mjs';
import { acceptPendingTerms, acceptCookieBanner, removeCookieBanners } from './auth.mjs';
import { MAX_ATTACHMENTS_PER_MESSAGE } from '../db/send_queue.mjs';

// Normalise the attachment inputs: `attachments` (v2 list) wins, else the
// legacy single `attachment` is wrapped. Pure — unit-tested.
export function normalizeAttachments({ attachment, attachments } = {}) {
  const list = Array.isArray(attachments) && attachments.length ? attachments : (attachment ? [attachment] : []);
  return list.filter(a => a && a.bytesB64).map((a, i) => ({
    filename: a.filename || `image-${i + 1}.jpg`,
    mime: a.mime || 'image/jpeg',
    bytesB64: a.bytesB64,
    label: a.label || null,
  }));
}

// best-effort count of attachments the compose UI shows as registered: our
// injected filenames in the page text, or remove/×-style controls inside an
// attachment container. Returns null when nothing attachment-like is visible.
async function countRegisteredAttachments(page, names) {
  return page.evaluate((wanted) => {
    const text = document.body?.innerText || '';
    const byName = wanted.filter(n => text.includes(n) || text.includes(n.replace(/\.\w+$/, ''))).length;
    const containers = [...document.querySelectorAll('[class*="attach" i], [id*="attach" i]')];
    let controls = 0;
    for (const c of containers) {
      controls += [...c.querySelectorAll('button, a, i, span')]
        .filter(e => /remove|delete|×|x$/i.test((e.textContent || e.getAttribute('aria-label') || e.title || '').trim()) ||
                     /remove|delete|close|trash/i.test(e.className || '')).length;
    }
    if (!byName && !controls) return null;
    return Math.max(byName, controls);
  }, names).catch(() => null);
}

// Attach an image to the compose form (GH#8). Clicks the "Attachments"
// control, waits for a file input, injects the file via in-page DataTransfer
// (no filesystem in Workers), and waits briefly for the UI to register it.
// Returns { attached, reason?, sentName } — caller decides what a failure means.
// The hidden input has multiple=false (recon, Nov 2026), so multi-attach
// calls this once per file; after the first file the Attachments control may
// be gone while the input remains, so the click is only required when no
// input is present yet.
async function attachImage(page, { filename, mime, bytesB64 }) {
  // The Attachments control is a TOGGLE: clicking it again while its panel is
  // open closes the panel and removes the file input — the second file of a
  // two-image send failed exactly that way (2026-11-07). Only click when no
  // file input exists yet.
  const present = await page.$('input[type="file"]').then(Boolean).catch(() => false);
  let opened = false;
  if (!present) {
    opened = await page.evaluate(() => {
      const a = [...document.querySelectorAll('a, button, label')]
        .find(e => /attach/i.test((e.textContent || '').trim()) && !/disabled/i.test(e.className || ''));
      if (!a) return false;
      a.click(); return true;
    }).catch(() => false);
    if (opened) await humanDelay(1500, 2500);
  }

  const hasInput = present || await page.waitForSelector('input[type="file"]', { timeout: opened ? 8000 : 2000 }).then(() => true).catch(() => false);
  if (!hasInput) {
    const diag = await page.evaluate(() => ({
      fileInputs: document.querySelectorAll('input[type="file"]').length,
      attachControls: [...document.querySelectorAll('a, button, label')].filter(e => /attach/i.test(e.textContent || '')).map(e => `${e.tagName}:${(e.textContent || '').trim().substring(0, 30)}`).slice(0, 6),
      text: (document.body?.innerText || '').replace(/\s+/g, ' ').substring(0, 240),
    })).catch(() => null);
    return { attached: false, reason: `${opened ? 'no file input appeared after opening Attachments' : 'Attachments control missing or disabled (and no file input present)'}${diag ? ` [inputs=${diag.fileInputs} controls=${diag.attachControls.join('|')} text=${diag.text}]` : ''}` };
  }

  // Higgsfield renders are ~3MB 1536px PNGs — over what Securus accepts (the
  // Send button never enables after the upload). Downscale in-page to a JPEG
  // before injecting; the compose page's own canvas does the work.
  let sendB64 = bytesB64, sendMime = mime, sendName = filename;
  if (bytesB64.length > 1200000 || /png/i.test(mime)) {
    const prepped = await page.evaluate(async (b64, mimeType, maxDim, quality) => {
      try {
        const img = new Image();
        await new Promise((res, rej) => { img.onload = res; img.onerror = () => rej(new Error('decode failed')); img.src = `data:${mimeType};base64,${b64}`; });
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        return { ok: true, b64: c.toDataURL('image/jpeg', quality).split(',')[1], w: c.width, h: c.height };
      } catch (e) { return { ok: false, err: e.message }; }
    }, bytesB64, mime, 1280, 0.85).catch(e => ({ ok: false, err: e.message }));
    if (prepped.ok && prepped.b64) {
      log('COMPOSE', `attachment downscaled to ${prepped.w}x${prepped.h} JPEG (${Math.round(prepped.b64.length * 0.75 / 1024)}KB)`);
      sendB64 = prepped.b64; sendMime = 'image/jpeg'; sendName = filename.replace(/\.\w+$/, '') + '.jpg';
    } else {
      log('COMPOSE', `attachment downscale failed (${prepped.err}) — injecting original`);
    }
  }

  // inject into the LAST file input — a UI that adds one input per slot puts
  // the empty one last; a single persistent input is also "last"
  const injected = await page.evaluate((b64, mimeType, name) => {
    try {
      const bytes = Uint8Array.from(atob(b64), ch => ch.charCodeAt(0));
      const file = new File([bytes], name, { type: mimeType });
      const dt = new DataTransfer();
      dt.items.add(file);
      const inputs = document.querySelectorAll('input[type="file"]');
      const input = [...inputs].find(i => !i.files || !i.files.length) || inputs[inputs.length - 1];
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    } catch (e) { return `err: ${e.message}`; }
  }, sendB64, sendMime, sendName).catch(e => `eval: ${e.message}`);
  if (injected !== true) return { attached: false, reason: `file injection failed (${injected})` };
  await humanDelay(2500, 4000); // allow upload/preview to register

  // best-effort confirmation: some UIs show the filename or a remove control
  const confirmed = await page.evaluate((name) => {
    const t = document.body?.innerText || '';
    return t.includes(name) || /remove|attached/i.test(t);
  }, sendName).catch(() => false);
  log('COMPOSE', `attachment ${confirmed ? 'confirmed' : 'injected (unconfirmed)'}: ${sendName}`);
  return { attached: true, confirmed, sentName: sendName };
}

// Attach every file in order (Securus input is single-file; cap 5). Any
// failure returns { ok:false } BEFORE Send is clicked — no stamp spent.
// Exported for the stub-page test (a typo in the return shape here failed a
// live send on 2026-11-07 after the attachments had already registered).
export async function attachAll(page, files) {
  const sentNames = [];
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    log('COMPOSE', `attaching ${i + 1}/${files.length}: ${f.filename}${f.label ? ` (${f.label})` : ''}`);
    const att = await attachImage(page, f);
    if (!att.attached) return { ok: false, index: i, reason: att.reason, attached: i };
    sentNames.push(att.sentName || f.filename);
    if (i < files.length - 1) await humanDelay(800, 1500);
  }
  const registered = await countRegisteredAttachments(page, sentNames);
  if (registered === null) log('COMPOSE', `${files.length} attachment(s) injected; page exposes no attachment count`);
  else if (registered < files.length) log('COMPOSE', `WARNING: ${files.length} attachment(s) injected but page shows ${registered}`);
  else log('COMPOSE', `${files.length} attachment(s) injected; page shows ${registered}`);
  return { ok: true, attached: files.length, registered, names: sentNames };
}

// scan the top rows of the sent folder for a subject (display truncates, so
// match on a 30-char prefix). Used for post-send verification AND to rescue
// ambiguous failures — a send that actually went through but was marked
// failed gets retried and double-sends (q#103, 2026-10-17).
async function sentFolderHas(page, subject) {
  let v = { verified: false, reason: 'not checked', topSubject: null };
  for (let attempt = 1; attempt <= 2; attempt++) {
    await inAppNav(page, urls, '^sent\\b|emessage/sent');
    await humanDelay(1500, 2500);
    v = await page.evaluate((subj) => {
      const rows = document.querySelectorAll('table tr');
      if (rows.length < 2) return { verified: false, reason: 'no rows in sent', topSubject: null };
      const topSubjects = [];
      for (let i = 1; i < Math.min(rows.length, 6); i++) {
        const cells = rows[i].querySelectorAll('td');
        if (cells.length >= 2) topSubjects.push(cells[1]?.textContent?.trim() || '');
      }
      const needle = subj.substring(0, 30);
      const matchIndex = topSubjects.findIndex(s => s.includes(needle));
      return {
        verified: matchIndex !== -1,
        matchRow: matchIndex,
        topSubject: topSubjects[0] || null,
        topSubjects,
        totalRows: rows.length - 1,
      };
    }, subject).catch(() => ({ verified: false, reason: 'eval failed', topSubject: null }));
    if (v.verified) break;
    log('COMPOSE', `sent-folder miss (attempt ${attempt}/2): top="${v.topSubject}"`);
  }
  return v;
}

export async function composeAndSend(page, { contactId, contactName, subject, body, attachment, attachments }) {
  const files = normalizeAttachments({ attachment, attachments });
  // more than the cap is a caller bug (phaseGenerate must overflow onto part
  // 2+ via chunkImageIds) — refuse rather than silently drop images the body
  // claims are attached (the F1 failure mode)
  if (files.length > MAX_ATTACHMENTS_PER_MESSAGE) {
    return { success: false, error: `Too many attachments (${files.length} > ${MAX_ATTACHMENTS_PER_MESSAGE}) — split across parts` };
  }
  log('COMPOSE', 'navigating to compose page...');

  // a previous part's failed compose can leave a modal or overlay up (e.g. an
  // open attachment dialog), which fast-fails every subsequent part in the
  // cycle (seen 2026-10-17: three failures within 30s). Clear anything that
  // isn't the T&C modal before navigating.
  await page.evaluate(() => {
    for (const o of document.querySelectorAll('.reveal-overlay, .reveal')) {
      const visible = !!(o.offsetWidth || o.offsetHeight);
      if (visible && !(o.innerText || '').toUpperCase().includes('TERMS')) o.remove();
    }
  }).catch(() => {});

  // Sept 2026 site: /products/emessage/* deep links bounce to /my-account until
  // the messaging app is launched (LAUNCH tile). Launch, then deep-link, then
  // fall back to clicking the in-app Compose link.
  // NEVER goto the compose URL — a full page load of /products/emessage/compose
  // reboots the app and bounces to /my-account (verified 2026-09-17). The only
  // way in: boot the app via LAUNCH, then click the in-app Compose control
  // (SPA route change, no document load).
  const gotoCompose = async () => {
    if (!page.url().includes('/products/emessage')) {
      const launched = await launchMessaging(page, urls);
      if (!launched) return false;
    }
    if (page.url().includes('compose')) return true;
    const clicked = await page.evaluate(() => {
      const el = [...document.querySelectorAll('a, button')].find(e =>
        /^compose\b/i.test((e.textContent || '').trim()) || /compose/i.test(e.getAttribute('href') || ''));
      if (el) { el.click(); return true; }
      return false;
    }).catch(() => false);
    if (!clicked) { log('COMPOSE', `no in-app Compose control at ${page.url()}`); return false; }
    await absorbNavigation(page, 2500);
    await humanDelay(1200, 2000);
    log('COMPOSE', `after Compose click → ${page.url()}`);
    return page.url().includes('compose');
  };

  log('COMPOSE', 'waiting for compose form to render...');
  let formReady = false;
  for (let attempt = 1; attempt <= 3; attempt++) {
    await gotoCompose();
    try {
      await page.waitForSelector(sel.contactDropdown, { visible: true, timeout: 15000 });
      formReady = true;
      break;
    } catch {
      log('COMPOSE', `form not found (attempt ${attempt}/3, at ${page.url()}), retrying...`);
      await humanDelay(2000, 4000);
    }
  }
  if (!formReady) {
    const pageText = await page.evaluate(() => document.body?.innerText?.substring(0, 500) || '').catch(() => '');
    log('COMPOSE', `form never rendered at ${page.url()}. Page text: ${pageText}`);
    return { success: false, error: `Compose form did not render after 3 attempts (last url: ${page.url()})` };
  }

  // dismiss any leftover modals (accept T&C properly — removing it just makes it reappear)
  await removeCookieBanners(page);
  const acceptedTerms = await acceptPendingTerms(page);
  const hasOverlay = await page.$('.reveal-overlay');
  if (hasOverlay || acceptedTerms) {
    if (hasOverlay && !acceptedTerms) {
      log('COMPOSE', 'dismissing leftover modal...');
      await page.evaluate(() => {
        const overlay = document.querySelector('.reveal-overlay');
        if (overlay) overlay.remove();
      });
    }
    await humanDelay(300, 500);
    await gotoCompose();
    await page.waitForSelector(sel.contactDropdown, { visible: true, timeout: 15000 });
  }

  // Select the recipient — and VERIFY it. With multiple contacts, sending to
  // the wrong inmate would be a serious, unrecoverable error, so we resolve the
  // option by both the securus id (value) AND the contact name (visible text),
  // then confirm the selected option's text matches the intended name before
  // proceeding. If we can't confidently select the right person, we abort.
  log('COMPOSE', `selecting contact ${contactId}${contactName ? ` (${contactName})` : ''}...`);
  const selection = await page.evaluate((sel_, wantId, wantName) => {
    const dd = document.querySelector(sel_);
    if (!dd) return { ok: false, reason: 'no dropdown' };
    const opts = [...dd.options].map(o => ({ value: o.value, text: (o.textContent || '').trim() }));
    const norm = (s) => (s || '').toUpperCase().replace(/\s+/g, ' ').trim();
    // prefer an option matching BOTH id and name; else id; else name
    let opt = opts.find(o => o.value === wantId && (!wantName || norm(o.text).includes(norm(wantName))));
    if (!opt) opt = opts.find(o => o.value === wantId);
    if (!opt && wantName) opt = opts.find(o => norm(o.text).includes(norm(wantName)));
    if (!opt) return { ok: false, reason: 'no matching option', options: opts.map(o => o.text) };
    dd.value = opt.value;
    dd.dispatchEvent(new Event('change', { bubbles: true }));
    return { ok: true, value: opt.value, text: opt.text };
  }, sel.contactDropdown, contactId, contactName || null);

  if (!selection.ok) {
    const diagUrl = page.url();
    const bodyHead = await page.evaluate(() => (document.body?.innerText || '').replace(/\s+/g, ' ').substring(0, 250)).catch(() => '');
    log('COMPOSE', `ERROR: could not select recipient (${selection.reason}) at ${diagUrl}; page: ${bodyHead}`);
    return { success: false, error: `Recipient not selectable: ${selection.reason} (url: ${diagUrl}) [${bodyHead.substring(0, 120)}]` };
  }
  // hard safety check: if we were told a name, the selected option MUST contain it
  if (contactName) {
    const norm = (s) => (s || '').toUpperCase().replace(/\s+/g, ' ').trim();
    if (!norm(selection.text).includes(norm(contactName))) {
      log('COMPOSE', `ABORT: selected "${selection.text}" does not match intended "${contactName}"`);
      return { success: false, error: `Recipient mismatch: selected "${selection.text}" ≠ "${contactName}"` };
    }
  }
  log('COMPOSE', `recipient confirmed: "${selection.text}" (value ${selection.value})`);
  await humanDelay(500, 1000);

  // scrape stamp balance (shown after contact selection)
  const stampBalance = await page.evaluate(() => {
    const text = document.body?.innerText || '';
    const m = text.match(/(\d+)\s*Stamps?\s*Available/i);
    return m ? parseInt(m[1], 10) : null;
  }).catch(() => null);
  if (stampBalance !== null) log('COMPOSE', `stamp balance: ${stampBalance}`);

  // wait for subject/body fields to be available after contact selection
  await page.waitForSelector(sel.subjectField, { visible: true, timeout: 10000 });
  await page.waitForSelector(sel.messageBody, { visible: true, timeout: 10000 });

  // fill subject
  log('COMPOSE', `subject: ${subject}`);
  await fillField(page, sel.subjectField, subject);
  await humanDelay(200, 400);

  // fill body
  log('COMPOSE', `body: ${body.substring(0, 100)}...`);
  await fillField(page, sel.messageBody, body);
  await humanDelay(200, 400);

  // verify form content
  const actualSubject = await page.$eval(sel.subjectField, el => el.value);
  const actualBody = await page.$eval(sel.messageBody, el => el.value);
  log('COMPOSE', `verified subject: "${actualSubject}"`);
  log('COMPOSE', `verified body length: ${actualBody.length} chars`);

  // attach images when requested — abort (no stamp spent) if any can't attach,
  // so the part retries rather than sending a reply that promises an image
  let attachmentReport = null;
  if (files.length) {
    const att = await attachAll(page, files);
    if (!att.ok) {
      log('COMPOSE', `ERROR: attachment ${att.index + 1}/${files.length} failed: ${att.reason}`);
      return { success: false, error: `Attachment ${att.index + 1}/${files.length} failed: ${att.reason}` };
    }
    attachmentReport = { requested: files.length, attached: att.attached, registered: att.registered };
  }

  // dismiss chat assistant popup if present
  await page.evaluate(() => {
    const banners = document.querySelectorAll('.modal-title.banner, [class*="popup-close"]');
    for (const b of banners) {
      const close = b.querySelector('.close-button, .popup-close-button') || b;
      if (close && /×/.test(close.textContent || '')) { close.click(); }
    }
  }).catch(() => {});
  await humanDelay(200, 400);

  // click Send
  await removeCookieBanners(page);
  log('COMPOSE', 'clicking Send...');
  await page.waitForSelector(sel.sendButton, { visible: true, timeout: 10000 });

  // poll for the Send button to become enabled — Angular runs async form
  // validation, and the button can lag behind (or never catch up to) a
  // programmatic fill. Nudge with REAL keystrokes in the body field: Angular's
  // validators key on ng-touched/ng-dirty, which only synthetic DOM events set
  // reliably — a focused space+backspace forces a genuine input cycle.
  // with an attachment, Send stays disabled while the upload is processed
  // server-side — poll much longer before concluding the form is stuck
  const maxNudges = files.length ? 25 : 6;
  let sendDisabled = await page.$eval(sel.sendButton, el => el.disabled);
  for (let attempt = 1; attempt <= maxNudges && sendDisabled; attempt++) {
    log('COMPOSE', `Send disabled, re-triggering form validation (attempt ${attempt}/${maxNudges})...`);
    try {
      await page.focus(sel.messageBody);
      await page.keyboard.press('End');
      await page.keyboard.type(' ', { delay: 20 });
      await page.keyboard.press('Backspace');
      await page.evaluate((s) => {
        const el = document.querySelector(s);
        if (el) el.dispatchEvent(new Event('blur', { bubbles: true }));
      }, sel.messageBody);
    } catch { /* field may have re-rendered; fall through to re-check */ }
    await humanDelay(700, 1100);
    sendDisabled = await page.$eval(sel.sendButton, el => el.disabled).catch(() => true);
  }

  if (sendDisabled) {
    log('COMPOSE', 'ERROR: Send button is disabled');
    const diag = await page.evaluate((bodySel, subjSel, dropSel) => {
      const body = document.querySelector(bodySel);
      const subj = document.querySelector(subjSel);
      const drop = document.querySelector(dropSel);
      return {
        text: document.body?.innerText?.substring(0, 500) || '',
        bodyLen: body?.value?.length ?? null,
        subjLen: subj?.value?.length ?? null,
        contactValue: drop?.value ?? null,
      };
    }, sel.messageBody, sel.subjectField, sel.contactDropdown);
    log('COMPOSE', `page text: ${diag.text}`);
    log('COMPOSE', `field state: body=${diag.bodyLen} subj=${diag.subjLen} contact=${diag.contactValue}`);
    return { success: false, error: 'Send button disabled', diag };
  }

  await humanDelay(300, 500);
  // use evaluate to click the specific send button (avoids chat popup intercepting)
  await page.evaluate(() => {
    const btn = [...document.querySelectorAll('button[type="submit"]')]
      .find(b => /^send$/i.test((b.textContent || '').trim()));
    if (btn) btn.click();
  });
  log('COMPOSE', 'send clicked, waiting for confirmation modal...');

  // wait for the stamp usage confirmation modal to appear
  let modalAppeared = false;
  try {
    await page.waitForSelector('.reveal-overlay', { visible: true, timeout: 10000 });
    modalAppeared = true;
  } catch {
    log('COMPOSE', 'no confirmation modal appeared — send may have failed');
  }
  await humanDelay(500, 1000);

  if (!modalAppeared) {
    const pageState = await page.evaluate(() => ({
      url: window.location.hash,
      text: document.body?.innerText?.substring(0, 500) || '',
      hasForm: !!document.querySelector('textarea#message'),
      buttons: [...document.querySelectorAll('button, input[type="submit"]')].map(b => ({
        text: (b.textContent || b.value || '').trim().substring(0, 40),
        type: b.type || '',
        disabled: b.disabled,
        visible: !!(b.offsetWidth || b.offsetHeight),
      })).filter(b => b.text),
      overlays: [...document.querySelectorAll('.reveal-overlay, .reveal, [class*="modal"]')].map(m => ({
        cls: (m.className || '').substring(0, 60),
        visible: !!(m.offsetWidth || m.offsetHeight),
        text: (m.innerText || '').substring(0, 200),
      })),
      charCount: document.querySelector('.char-count, [class*="char"], [class*="count"]')?.textContent || null,
    }));
    log('COMPOSE', `no modal state: url=${pageState.url}, hasForm=${pageState.hasForm}, text=${pageState.text.substring(0, 200)}`);
    const rescue = await sentFolderHas(page, subject).catch(() => null);
    if (rescue?.verified) {
      log('COMPOSE', 'RESCUE: no modal seen but message IS in sent folder — treating as sent');
      return { success: true, verified: true, rescued: true, sentVerification: rescue };
    }
    return { success: false, error: 'No confirmation modal appeared after clicking Send', pageState };
  }

  // handle stamp usage confirmation modal — click the Confirm button
  // (the T&C modal is also a .reveal-overlay; accept it and retry if it's in the way)
  let confirmed = false;
  for (let pass = 1; pass <= 2 && !confirmed; pass++) {
    const modalButtons = await page.$$('.reveal-overlay button');
    for (const btn of modalButtons) {
      const text = await page.evaluate(el => el.textContent?.trim(), btn);
      log('COMPOSE', `modal button: "${text}"`);
      if (text && text.toLowerCase().includes('confirm')) {
        await humanDelay(300, 500);
        await btn.click();
        confirmed = true;
        log('COMPOSE', 'CONFIRMED! message sending...');
        break;
      }
    }

    if (!confirmed && pass === 1) {
      const acceptedMidSend = await acceptPendingTerms(page);
      if (!acceptedMidSend) break;
      log('COMPOSE', 'T&C modal was blocking — accepted, re-checking for confirm modal...');
      await page.waitForSelector('.reveal-overlay', { visible: true, timeout: 10000 }).catch(() => {});
      await humanDelay(500, 1000);
    }
  }

  if (!confirmed) {
    const modalText = await page.evaluate(() => {
      const overlay = document.querySelector('.reveal-overlay');
      return overlay?.innerText?.substring(0, 500) || 'no overlay text';
    });

    // Securus has used several wordings for the same out-of-stamps modal:
    // "INSUFFICIENT STAMPS" and (Oct 2026) "NOT ENOUGH STAMPS / Sorry we are
    // unable to process your request" — both carry a PURCHASE STAMPS button.
    if (/insufficient stamps|not enough stamps|purchase\s*stamps/i.test(modalText)) {
      log('COMPOSE', 'ERROR: insufficient stamps — purchase required before sending');
      // dismiss via Cancel so the session stays clean
      await page.evaluate(() => {
        const overlay = document.querySelector('.reveal-overlay');
        const cancel = overlay && [...overlay.querySelectorAll('button, a.button')]
          .find(b => /cancel/i.test(b.textContent || ''));
        if (cancel) cancel.click();
      }).catch(() => {});
      return { success: false, error: 'Insufficient stamps — purchase stamps to resume sending', insufficientStamps: true, modalText };
    }

    // Dec 2026: Securus caps attachments per day. After 14 images sent in one
    // evening, every further send with ANY attachment opened an Error modal
    // "You have reached the maximum number of attachments." — the part is not
    // sent and must wait for the daily reset, so don't burn its retries.
    if (/maximum number of attachments/i.test(modalText)) {
      log('COMPOSE', 'ERROR: attachment limit reached — Securus daily attachment cap');
      await page.evaluate(() => {
        const overlay = document.querySelector('.reveal-overlay');
        const close = overlay && [...overlay.querySelectorAll('button, a.button, .close-button')]
          .find(b => /cancel|close|×|ok/i.test(b.textContent || ''));
        if (close) close.click();
      }).catch(() => {});
      return { success: false, error: 'Securus attachment limit reached — daily cap on attachments', attachmentLimit: true, modalText };
    }

    log('COMPOSE', 'ERROR: could not find Confirm button in modal');
    log('COMPOSE', `modal content: ${modalText}`);
    const rescue = await sentFolderHas(page, subject).catch(() => null);
    if (rescue?.verified) {
      log('COMPOSE', 'RESCUE: Confirm not found but message IS in sent folder — treating as sent');
      return { success: true, verified: true, rescued: true, sentVerification: rescue };
    }
    return { success: false, error: 'Confirm button not found in modal', modalText };
  }

  // wait for page to process send
  await humanDelay(2000, 3000);

  const postUrl = page.url();
  const postSendState = await page.evaluate(() => {
    const overlay = document.querySelector('.reveal-overlay');
    const composeForm = document.querySelector('textarea#message');
    return {
      hasOverlay: !!overlay,
      hasComposeForm: !!composeForm,
      url: window.location.hash,
      bodyText: document.body?.innerText?.substring(0, 500) || '',
    };
  });
  log('COMPOSE', `post-send state: url=${postSendState.url}, overlay=${postSendState.hasOverlay}, form=${postSendState.hasComposeForm}`);

  // if compose form is gone or URL changed from compose, likely success
  const leftCompose = !postSendState.url.includes('/compose') || !postSendState.hasComposeForm;

  // verify by scanning the TOP ROWS of the sent folder for our subject.
  // A verification miss when the message actually sent is worse than a false
  // failure looks: the part gets marked failed, the inbound stays unresponded,
  // and a retry would double-send. So scan 5 rows, and reload once on a miss.
  log('COMPOSE', 'verifying send — checking sent folder...');
  const verification = await sentFolderHas(page, subject);

  log('COMPOSE', `sent folder: match=${verification.verified} (row ${verification.matchRow}), top="${verification.topSubject}", rows=${verification.totalRows}`);

  const verified = verification.verified && leftCompose;

  // Confirm WAS clicked at this point. A sent-folder miss after a real send
  // marked q#103 failed and double-sent it on retry (2026-10-17) — so when the
  // compose form is gone, trust the Confirm click even without folder proof;
  // the confirmed_sent reconciliation job catches true losses later.
  const success = verified || leftCompose || verification.verified;

  if (verified) {
    log('COMPOSE', 'VERIFIED: message confirmed in sent folder');
  } else if (success) {
    log('COMPOSE', `UNVERIFIED but Confirm clicked (leftCompose=${leftCompose}, folderMatch=${verification.verified}) — treating as sent`);
  } else {
    log('COMPOSE', 'FAILED: Confirm clicked but compose form still present and not in sent folder');
  }

  return { success, postUrl, verified, leftCompose, sentVerification: verification, stampBalance, attachments: attachmentReport };
}
