const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { transformSync } = require('esbuild');
function load(file, mocks, extras = {}) {
  const module = { exports: {} };
  const code = transformSync(fs.readFileSync(file, 'utf8'), { loader: 'ts', format: 'cjs' }).code;
  vm.runInNewContext(code, { module, exports: module.exports, setTimeout, clearTimeout, AbortController, Date,
    require(name) { if (name in mocks) return mocks[name]; throw new Error(name); }, ...extras });
  return module.exports;
}
const rules = load('src/data/launchAccessRules.ts', {});
const feedbackRules = load('src/data/feedbackRules.ts', {});
const cutoff = Date.parse('2026-12-15T19:51:00+09:00');
function access(storage = new Map(), { open = true, offline = false, failWrite = false, installedAt = cutoff } = {}) {
  let requests = 0;
  const api = load('src/data/launchAccess.ts', {
    '@react-native-async-storage/async-storage': {
      async getItem(k) { return storage.get(k) ?? null; },
      async setItem(k, v) { if (failWrite) throw new Error('disk full'); storage.set(k, v); },
    },
    'expo-application': { async getInstallationTimeAsync() { return new Date(installedAt); } },
    'react-native': { Platform: { OS: 'ios' } },
    './launchAccessRules': rules,
  }, { fetch: async () => {
    requests++;
    if (offline) throw new Error('offline');
    return { ok: true, json: async () => ({ schema: 1, campaignId: 'launch', enrollmentOpen: open }) };
  } });
  return { api, storage, requests: () => requests };
}
(async () => {
  const original = access();
  await Promise.all([original.api.initLaunchAccess(), original.api.initLaunchAccess()]);
  assert.equal(original.requests(), 1);
  assert.equal(original.api.isLaunchFreeActive(), true);
  const returning = access(original.storage, { open: false, offline: true });
  await returning.api.initLaunchAccess();
  assert.equal(returning.api.isLaunchFreeActive(), true);
  assert.equal(returning.requests(), 0); // Previously enrolled users never depend on the policy server.
  const newcomer = access(new Map(), { open: false });
  await newcomer.api.initLaunchAccess();
  assert.equal(newcomer.api.isLaunchFreeActive(), false);
  assert.equal(newcomer.api.launchAccessStatus(), 'ready');
  const installedEarlier = access(new Map(), { open: false, offline: true, installedAt: cutoff - 1 });
  await installedEarlier.api.initLaunchAccess();
  assert.equal(installedEarlier.api.isLaunchFreeActive(), true);
  assert.equal(installedEarlier.requests(), 0);
  assert.equal(JSON.parse(installedEarlier.storage.get('fire6:launch-access:v1')).campaignId, 'existing-install-2026-12');
  const laterLaunch = access(installedEarlier.storage, { open: false, offline: true, installedAt: NaN });
  await laterLaunch.api.initLaunchAccess();
  assert.equal(laterLaunch.api.isLaunchFreeActive(), true);
  const unknownInstall = access(new Map(), { open: false, installedAt: NaN });
  await unknownInstall.api.initLaunchAccess();
  assert.equal(unknownInstall.api.isLaunchFreeActive(), false);
  assert.equal(unknownInstall.api.launchAccessStatus(), 'error');
  const unsavedExistingInstall = access(new Map(), { installedAt: cutoff - 1, failWrite: true });
  await unsavedExistingInstall.api.initLaunchAccess();
  assert.equal(unsavedExistingInstall.api.isLaunchFreeActive(), false);
  assert.equal(unsavedExistingInstall.api.launchAccessStatus(), 'error');
  const offline = access(new Map(), { offline: true });
  await offline.api.initLaunchAccess();
  assert.equal(offline.api.isLaunchFreeActive(), false);
  assert.equal(offline.api.launchAccessStatus(), 'error');
  const diskFull = access(new Map(), { failWrite: true });
  await diskFull.api.initLaunchAccess();
  assert.equal(diskFull.api.isLaunchFreeActive(), false);
  const corrupt = access(new Map([['fire6:launch-access:v1', 'broken json']]));
  await corrupt.api.initLaunchAccess();
  assert.equal(corrupt.api.isLaunchFreeActive(), true);

  let charged = 0;
  const sdk = { configure() {}, addCustomerInfoUpdateListener() {},
    async getCustomerInfo() { return { entitlements: { all: {}, active: {} } }; },
    async purchasePackage() { charged++; return { customerInfo: { entitlements: { all: {}, active: { pro: {} } } } }; },
  };
  const purchasesFor = launch => load('src/data/purchases.ts', {
    'react-native': { Platform: { OS: 'ios' } }, 'react-native-purchases': sdk, './launchAccess': launch,
  }, { __DEV__: false });
  const freePurchases = purchasesFor(returning.api);
  await freePurchases.initPurchases();
  assert.equal(freePurchases.isProActive(), true);
  assert.equal(await freePurchases.purchasePro({}), true);
  assert.equal(charged, 0); // Never charge a granted installation.
  const blocked = purchasesFor(offline.api);
  await assert.rejects(() => blocked.purchasePro({}), /Proの利用状況/);
  const existingInstallPurchases = purchasesFor(installedEarlier.api);
  await existingInstallPurchases.initPurchases();
  assert.equal(existingInstallPurchases.isProActive(), true);
  assert.equal(await existingInstallPurchases.purchasePro({}), true);
  assert.equal(charged, 0);
  const paidPurchases = purchasesFor(newcomer.api);
  await paidPurchases.initPurchases();
  await newcomer.api.initLaunchAccess(); // Checkout stays blocked until the fresh policy check finishes.
  assert.equal(await paidPurchases.purchasePro({}), true);
  assert.equal(charged, 1); // Later users can buy the existing product normally.

  let now = new Date(2026, 10, 1, 18).getTime(), reviews = 0, mailUrl = '', available = true, alerts = 0;
  class Clock extends Date { static now() { return now; } }
  const storage = new Map();
  const feedbackDependencies = {
    '@react-native-async-storage/async-storage': {
      async getItem(k) { return storage.get(k) ?? null; }, async setItem(k, v) { storage.set(k, v); },
    },
    'react-native': { Platform: { OS: 'ios' }, Alert: { alert() { alerts++; } }, Linking: { async openURL(url) { mailUrl = url; } } },
    'expo-store-review': { async isAvailableAsync() { return available; }, async requestReview() { reviews++; } },
    'expo-application': { nativeApplicationVersion: '1.3.0', nativeBuildVersion: 'test' },
    './feedbackRules': feedbackRules,
  };
  const feedback = load('src/data/feedback.ts', feedbackDependencies, { Date: Clock, __DEV__: false });
  await feedback.initFeedback();
  assert.equal(await feedback.offerFeedback(), false); // No startup prompt.
  now = new Date(2026, 10, 3).getTime() - 1;
  assert.equal(await feedback.offerFeedback(), false);
  now++;
  for (let i = 1; i <= 4; i++) {
    if (i > 1) {
      now += feedbackRules.FEEDBACK_INTERVAL_MS - 1;
      assert.equal(await feedback.offerFeedback(), false);
      now++;
    }
    await feedback.recordFeedbackStudy(now - 86400000);
    await feedback.recordFeedbackStudy(now - 60000);
    await feedback.recordFeedbackStudy(now);
    const results = await Promise.all([feedback.offerFeedback(), feedback.offerFeedback()]);
    assert.equal(results.filter(Boolean).length, 1); // No duplicate checkpoint prompt.
    assert.equal(reviews, i);
  }
  now += feedbackRules.FEEDBACK_INTERVAL_MS;
  available = false;
  assert.equal(await feedback.offerFeedback(), false); // No automatic email prompt or fallback.
  await feedback.openRequestEmail();
  assert.ok(mailUrl.startsWith('mailto:contact@safa-lang.com?'));
  assert.ok(decodeURIComponent(mailUrl).includes('ご意見・ご要望'));
  assert.ok(decodeURIComponent(mailUrl).includes('1.3.0'));
  await feedback.openAppReview();
  assert.equal(mailUrl, 'https://apps.apple.com/app/id6823598014?action=write-review');
  const savedSchedule = storage.get('fire6:feedback:v1');
  assert.equal(await feedback.feedbackDevToolsAvailable(), true); // TestFlight can use diagnostics without a purchase.
  await feedback.triggerReviewForDevelopment();
  assert.equal(alerts, 1); // Explain Apple's TestFlight restriction instead of silently failing.
  assert.equal(reviews, 4);
  available = true;
  assert.equal(await feedback.feedbackDevToolsAvailable(), false); // Production excludes these diagnostics.
  await feedback.triggerReviewForDevelopment();
  assert.equal(reviews, 4);
  assert.equal(storage.get('fire6:feedback:v1'), savedSchedule); // No effect on the normal schedule.
  // Existing installations keep their dates, but three old API calls never mean three actual displays.
  const oldSchedule = { firstUsedAt: now - 60 * 86400000, lastOfferedAt: now - feedbackRules.FEEDBACK_INTERVAL_MS, reviewAttempts: [now - 30 * 86400000, now - 20 * 86400000, now - 10 * 86400000] };
  storage.set('fire6:feedback:v1', JSON.stringify(oldSchedule));
  const migrated = load('src/data/feedback.ts', feedbackDependencies, { Date: Clock, __DEV__: false });
  await migrated.initFeedback();
  assert.equal(await migrated.offerFeedback(), false); // New learning is still required after an OTA.
  await migrated.recordFeedbackStudy(now - 86400000);
  await migrated.recordFeedbackStudy(now - 60000);
  await migrated.recordFeedbackStudy(now);
  assert.equal(await migrated.offerFeedback(), true);
  assert.equal(reviews, 5);
  assert.equal(JSON.parse(storage.get('fire6:feedback:v1')).firstUsedAt, oldSchedule.firstUsedAt);
  console.log('PASS: launch rights, payment guards, third-day/10-day feedback, new-learning requirement, cross-checkpoint deduplication and OS-owned display limit, email, review link, TestFlight diagnostics and production exclusion');
})().catch(error => { console.error(error); process.exitCode = 1; });
