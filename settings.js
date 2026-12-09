/* Gift Wrap Mode: settings shared by the content script and the popup. */
(function (root) {
  'use strict';

  // Where the "email me" notice and the popup send people. Change it here only.
  const SUPPORT_EMAIL = 'giftwrapmode@gmail.com';

  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function fromYMD(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
  }

  function today() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function short(d) {
    return `${MONTHS[d.getMonth()]} ${d.getDate()}`;
  }

  // The season runs Nov 1 to Dec 26. From January to October the default is
  // last year's season, which has ended, so nothing is wrapped.
  function seasonDefaults(now = today()) {
    const year = now.getMonth() >= 10 ? now.getFullYear() : now.getFullYear() - 1;
    return { enabled: true, wrapSince: `${year}-11-01`, unwrapOn: `${year}-12-26` };
  }

  // Saved dates from an earlier season roll forward to this season's defaults.
  function resolve(stored) {
    const defaults = seasonDefaults();
    const s = stored || {};
    const enabled = s.enabled !== false;
    const since = fromYMD(s.wrapSince);
    const until = fromYMD(s.unwrapOn);
    if (!since || !until || until < fromYMD(defaults.wrapSince)) {
      return { ...defaults, enabled };
    }
    return { enabled, wrapSince: s.wrapSince, unwrapOn: s.unwrapOn };
  }

  function status(settings, now = today()) {
    const since = fromYMD(settings.wrapSince);
    const until = fromYMD(settings.unwrapOn);
    if (!settings.enabled) return { active: false, reason: 'off' };
    if (!since || !until || since >= until) return { active: false, reason: 'invalid' };
    if (now >= until) return { active: false, reason: 'ended', since, until };
    if (now < since) return { active: false, reason: 'not-started', since, until };
    return { active: true, reason: 'on', since, until };
  }

  function describe(settings) {
    const st = status(settings);
    switch (st.reason) {
      case 'off': return 'Off. Nothing is wrapped.';
      case 'invalid': return 'The unwrap date has to come after the start date.';
      case 'ended': return 'Season over. Everything is unwrapped.';
      case 'not-started': return `Starts ${short(st.since)}.`;
      default: return `On. Orders placed since ${short(st.since)} stay wrapped until ${short(st.until)}.`;
    }
  }

  root.GiftWrapSettings = { SUPPORT_EMAIL, fromYMD, today, seasonDefaults, resolve, status, describe };
})(globalThis);
