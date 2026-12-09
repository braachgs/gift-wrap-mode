/* Gift Wrap Mode: popup settings. */
(function () {
  'use strict';

  const S = window.GiftWrapSettings;
  const $ = (id) => document.getElementById(id);
  const store = chrome.storage.local;

  function render(settings) {
    $('enabled').checked = settings.enabled;
    $('since').value = settings.wrapSince;
    $('until').value = settings.unwrapOn;
    $('fields').classList.toggle('dim', !settings.enabled);
    $('status').textContent = S.describe(settings);
  }

  function save() {
    const settings = {
      enabled: $('enabled').checked,
      wrapSince: $('since').value,
      unwrapOn: $('until').value,
    };
    store.set({ gwSettings: settings });
    $('fields').classList.toggle('dim', !settings.enabled);
    $('status').textContent = S.describe(settings);
  }

  $('support').href = `mailto:${S.SUPPORT_EMAIL}?subject=${encodeURIComponent('Gift Wrap Mode')}`;
  $('support').title = S.SUPPORT_EMAIL;

  store.get(['gwSettings'], (r) => render(S.resolve(r && r.gwSettings)));

  $('enabled').addEventListener('change', save);
  $('since').addEventListener('change', save);
  $('until').addEventListener('change', save);

  $('rewrap').addEventListener('click', () => {
    store.set({ gwRewrapAt: Date.now() });
    const b = $('rewrap');
    b.textContent = 'All wrapped up';
    setTimeout(() => { b.textContent = 'Wrap everything back up'; }, 1500);
  });
})();
