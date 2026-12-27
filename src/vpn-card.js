/**
 * vpn-card / vpn-mini-card: the peers of the home's VPNs (Tailscale, WireGuard, NetBird, Headscale), illustrated. The
 * plan of the tunnels from home, the traffic, what to look at (a lost site, a key to renew), the last 24 hours and the
 * networks.
 * https://github.com/juju35/ha-vpn-card
 */

// One loop of the dashes running in the tunnels (s).
const VP_LOOP = 0.8;
// The history is fetched again every five minutes.
const VP_REFRESH = 5 * VP_MIN;
// The times ("2 min ago") are drawn again every 15 s.
const VP_TICK = 15 * 1000;
const VP_STORE = "vpn-card:muted";
// The plan: a node's height and the gap under it (px), the least height of the home's tile.
const VP_NODE = 42;
const VP_GAP = 8;
const VP_HOME = 112;

// ── Banner ───────────────────────────────────────────────────────────────────
// The illustrated header's scene: 230 × 80, drawn to the banner's right edge. The home, and in the cross-section of the
// ground the tunnel to a remote office and a cabin, a padlock on it; dashes run in it (animated). A lost peer turns the
// cabin's stretch red and puts out its light. By night (the dark theme) the windows are lit.
const vpHouseDefs = (u) => `<linearGradient id="${u}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8cf3f"/><stop offset="1" stop-color="#6fae28"/></linearGradient><linearGradient id="${u}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f6790"/><stop offset="1" stop-color="#48607f"/></linearGradient><linearGradient id="${u}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#375a80"/><stop offset="1" stop-color="#405874"/></linearGradient><linearGradient id="${u}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a2a"/><stop offset="1" stop-color="#f6461a"/></linearGradient><linearGradient id="${u}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f63dc"/><stop offset="1" stop-color="#1450bd"/></linearGradient><linearGradient id="${u}c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f8f8f"/><stop offset="1" stop-color="#b9b9b9"/></linearGradient><linearGradient id="${u}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0a0"/><stop offset="1" stop-color="#ffd94a"/></linearGradient><linearGradient id="${u}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17d0b4"/><stop offset="1" stop-color="#0bb79c"/></linearGradient><linearGradient id="${u}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8cc63a"/><stop offset="1" stop-color="#5a9e24"/></linearGradient>`;
const vpHouse = (u, x, y, s) => `<g transform="translate(${x - 414 * s} ${y - 690 * s}) scale(${s})"><path d="M445 350L638 190L820 350V690H445Z" fill="url(#${u}w)"/><path d="M820 345H1285V690H820Z" fill="url(#${u}v)"/><path d="M820 345H1285V372H820Z" fill="#0c1f38" opacity=".25"/><path d="M638 160H1085L1312 345V356H832Z" fill="url(#${u}r)"/><path d="M830 342H1312V357H830Z" fill="#dd3a10"/><path d="M414 345L638 163L834 340V357H820L638 197L446 357H414Z" fill="url(#${u}r)"/><path d="M416 344L638 164L832 341" stroke="#ff9a4a" stroke-width="6" fill="none"/><path d="M676 82H772V190H730L676 160Z" fill="url(#${u}c)"/><rect x="661" y="45" width="126" height="38" rx="7" fill="#a6a6a6"/><path d="M728 45V188" stroke="#fff" stroke-width="3" opacity=".4"/><path d="M756 197H818L878 300H816Z" fill="url(#${u}p)" stroke="#cfe0ff" stroke-width="5"/><path d="M820 197H882L942 300H880Z" fill="url(#${u}p)" stroke="#cfe0ff" stroke-width="5"/><path d="M786 249H913" stroke="#cfe0ff" stroke-width="4"/><path d="M948 197H1010L1070 300H1008Z" fill="url(#${u}p)" stroke="#cfe0ff" stroke-width="5"/><path d="M1012 197H1074L1134 300H1072Z" fill="url(#${u}p)" stroke="#cfe0ff" stroke-width="5"/><path d="M978 249H1105" stroke="#cfe0ff" stroke-width="4"/><circle cx="638" cy="286" r="25" fill="#17304f" stroke="#5a7796" stroke-width="4"/><rect x="531" y="412" width="210" height="138" rx="4" fill="#a5680f"/><rect x="543" y="423" width="85.0" height="118" fill="url(#${u}g)"/><rect x="644.0" y="423" width="85.0" height="118" fill="url(#${u}g)"/><path d="M543 482H729" stroke="#a5680f" stroke-width="5"/><path d="M555 536L622.0 440M658.0 536L719 440" stroke="#fff" stroke-width="9" opacity=".4"/><rect x="1057" y="412" width="178" height="138" rx="4" fill="#a5680f"/><rect x="1069" y="423" width="69.0" height="118" fill="url(#${u}g)"/><rect x="1154.0" y="423" width="69.0" height="118" fill="url(#${u}g)"/><path d="M1069 482H1223" stroke="#a5680f" stroke-width="5"/><path d="M1081 536L1132.0 440M1168.0 536L1213 440" stroke="#fff" stroke-width="9" opacity=".4"/><path d="M880 414H1010V668H880Z" fill="#1b3350"/><rect x="882" y="420" width="112" height="250" fill="url(#${u}d)"/><rect x="917" y="465" width="42" height="44" fill="#ffe680"/><circle cx="894" cy="556" r="8" fill="#e6c25a"/><rect x="855" y="669" width="177" height="21" rx="3" fill="#8593a3"/></g>`;
const vpTree = (u, x, y, s) => `<g transform="translate(${x - 264 * s} ${y - 690 * s}) scale(${s})"><ellipse cx="253" cy="280" rx="205" ry="182" fill="url(#${u}t)" stroke="#c0e05a" stroke-width="6"/><path d="M264 262V690M264 365L196 314M268 395L334 350" stroke="#6e4027" stroke-linecap="round" stroke-width="18"/><path d="M250 420L247 690H282L279 420Z" fill="#6e4027"/></g>`;
const vpLg = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const VP_LOCK = "M12 17a2 2 0 0 0 2-2 2 2 0 0 0-2-2 2 2 0 0 0-2 2 2 2 0 0 0 2 2m6-9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V10c0-1.110.9-2 2-2h1V6a5 5 0 0 1 5-5 5 5 0 0 1 5 5v2h1m-6-5a3 3 0 0 0-3 3v2h6V6a3 3 0 0 0-3-3Z";
const vpScene = ({ night, alert, live, animate, uid }) => {
  const u = `vp${uid}`;
  const G = !live ? "#8b96a5" : night ? "#5fd39a" : "#1f7a44";
  const R = alert ? (night ? "#ff8a8a" : "#c62f2f") : G;
  const wall = night ? "#0f1622" : "#5b6675";
  const pipe = night ? "#2c3a50" : "#dfe8f3";
  const run = live && animate ? `<animate attributeName="stroke-dashoffset" values="9;0" dur="${VP_LOOP}s" repeatCount="indefinite"/>` : "";
  const main = "M92 54V66Q92 73 100 73H192Q199 73 199 66V54";
  const tunnel = `<g fill="none"><path d="${main}M154 73V54" stroke="${wall}" stroke-width="8"/><path d="${main}M154 73V54" stroke="${pipe}" stroke-width="5"/>
    <path class="flow" d="M92 54V66Q92 73 100 73H154V54" stroke="${G}" stroke-width="1.8" stroke-dasharray="5 4">${run}</path><path class="flow" d="M154 73H192Q199 73 199 66V54" stroke="${R}" stroke-width="1.8" stroke-dasharray="5 4">${alert ? "" : run}</path></g>
    <circle cx="123" cy="73" r="6.5" fill="${night ? "#1e2633" : "#fff"}" stroke="${G}" stroke-width="1.4"/><path transform="translate(118.800 68.600) scale(.35)" d="${VP_LOCK}" fill="${G}"/>`;
  const office = `<path d="M136 54V31H172V54Z" fill="${night ? "#39465a" : "#c9d3df"}"/><path d="M134 31H174V28H134Z" fill="${night ? "#55637a" : "#8a97a8"}"/>${[35, 43].map((y) => [140, 149, 158, 166].map((x, i) => `<rect x="${x}" y="${y}" width="5" height="5" fill="${night ? (i % 3 ? "#ffe08a" : "#2a3444") : "#7db2ff"}"/>`).join("")).join("")}<rect x="150" y="49" width="8" height="5" fill="${night ? "#2a3444" : "#5b6675"}"/>
    <path d="M164 28V22M160 24q4 -4 8 0" stroke="${night ? "#aeb9c9" : "#5b6675"}" stroke-width="1.1" fill="none" stroke-linecap="round"/>`;
  const cabin = `<path d="M180 54V38L199 25L218 38V54Z" fill="${night ? "#6b4a33" : "#b98052"}"/>${[42, 46, 50].map((y) => `<path d="M180 ${y}H218" stroke="#7d5230" stroke-width=".7"/>`).join("")}<path d="M176 39L199 22L222 39L219 42L199 27L179 42Z" fill="${night ? "#d5dde8" : "#5f6b7a"}"/>
    <rect x="185" y="41" width="10" height="8" fill="${alert || !live ? "#3a4250" : "#ffe08a"}" stroke="#6e4527"/><rect x="202" y="40" width="9" height="14" fill="#6e4527"/>
    ${alert ? `<circle cx="181" cy="29" r="6.5" fill="${R}"/><path d="M181 25.800V30M181 32V32.300" stroke="${night ? "#1e222a" : "#fff"}" stroke-width="1.8" stroke-linecap="round"/>` : ""}`;
  return `<defs>${vpHouseDefs(u)}</defs>${vpTree(u, 50, 55, 0.045)}${vpHouse(u, 58, 55, 0.062)}${tunnel}${office}${cabin}`;
};

// Behind the scene, edge to edge: the hills, the ground cut open and its stones.
const vpBack = (night, uid) =>
  `<defs>${vpLg(`vp${uid}e`, night ? "#4a3a2c" : "#c29d76", night ? "#33281e" : "#a98360")}</defs><path d="M0 56Q70 42 140 50T270 40T380 46V80H0Z" fill="${night ? "#1b3329" : "#c0d9ab"}"/><path d="M0 54.500H380V80H0Z" fill="url(#vp${uid}e)"/><path d="M0 53H380V57H0Z" fill="${night ? "#2f5a3b" : "#7fb35f"}"/>${[20, 60, 118, 160, 248, 322, 366].map((x, n) => `<ellipse cx="${x}" cy="${63 + (n % 3) * 5}" rx="4" ry="1.8" fill="#000" opacity=".12"/>`).join("")}`;

// The status pill's place, decided by measurement after each render and each new width (the same rule on every
// card): on the title row, right after the title, only when the whole title and the pill's whole label fit there;
// otherwise on its own line under the subtitle (clamped to one line). When the label is still cut there, or the text
// block leaves the banner or runs over its ground strip, the pill keeps its dot alone, on the title row (its label
// stays in title and aria-label). A card of 200 px or less shows the dot alone anyway (CSS), beside the title.
// A text's whole width (px, fractional), cut or not: its text measured by a range, which neither the ellipsis nor the
// box clips — scrollWidth and clientWidth are whole pixels, so a text cut by less than one went unseen.
const vpTextWidth = (el) => {
  let w = 0;
  try {
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(el);
    w = range.getBoundingClientRect().width;
  } catch {
    // No range (an old engine): the box's measures below.
  }
  return Math.max(w, el.scrollWidth > el.clientWidth ? el.scrollWidth : el.getBoundingClientRect().width);
};
const vpPlacePill = (head, row, ground) => {
  if (!head) return;
  head.removeAttribute("data-wrap");
  head.removeAttribute("data-dot");
  const pill = row.querySelector(":scope > .bpill, :scope > .pill");
  const text = pill?.querySelector(".bpt, .pt");
  if (!text?.getBoundingClientRect || text.getBoundingClientRect().width <= 1) return;
  const name = row.querySelector(".title");
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  const title = name ? vpTextWidth(name) + gap : 0;
  if (title + pill.getBoundingClientRect().width <= row.getBoundingClientRect().width + 0.05) return;
  head.setAttribute("data-wrap", "");
  const box = row.parentElement.getBoundingClientRect();
  const frame = head.getBoundingClientRect();
  const out = ground && (box.bottom > ground.getBoundingClientRect().top + 0.5 || box.top < frame.top - 0.5);
  if (vpTextWidth(text) > text.getBoundingClientRect().width + 0.05 || out) {
    head.removeAttribute("data-wrap");
    head.setAttribute("data-dot", "");
  }
};

// ── Card ─────────────────────────────────────────────────────────────────────
class VpnCard extends RcCard {
  static tag = "vpn-card";
  static i18n = VP_I18N;
  static defaults = {
    watch: "auto",
    timeout: 5,
    grace: 5,
    expiry_days: 14,
    max_nodes: 7,
    history: "folded",
    list: "folded",
    show_plan: true,
    show_updates: true,
    illustration: true,
    illustration_theme: "auto",
    show_subtitle: true,
    animations: true,
  };

  // Everything is found by itself: the devices of the VPN integrations.
  static getStubConfig() {
    return {};
  }

  getCardSize() {
    return 3 + Math.min(Number(this._config?.max_nodes) || 7, this._items?.peers?.length ?? 1);
  }

  connectedCallback() {
    super.connectedCallback?.();
    this._timer ??= setInterval(() => this._tick(), VP_TICK);
    this._tick();
    // A new width: the status pill is fitted again (in the next frame, and only for a new width).
    if (typeof ResizeObserver !== "function") return;
    this._resize ??= new ResizeObserver((entries) => {
      const w = entries.at(-1).contentRect.width;
      if (w === this._fitWidth) return;
      this._fitWidth = w;
      cancelAnimationFrame(this._fitFrame);
      this._fitFrame = requestAnimationFrame(() => this._fitPill());
    });
    this._resize.observe(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback?.();
    clearInterval(this._timer);
    this._timer = undefined;
    this._resize?.disconnect();
    this._fitWidth = undefined;
    if (this._fitFrame) cancelAnimationFrame(this._fitFrame);
  }

  // The times go on without a new state; held during a press, as `hass` is.
  _tick() {
    if (this._pressing || this._dragging) this._deferred = true;
    else this._render();
  }

  // The peers, looked for again only when the config or the registries change, an entity comes or goes, and every minute:
  // those written in a sensor's attributes come without any of that.
  _found() {
    const h = this._hass;
    return rcMemo((this._memo ||= {}), "found", [this._config, h.entities, h.devices, Object.keys(h.states).length, Math.floor(Date.now() / VP_MIN)], () => vpDiscover(h, this._config));
  }

  // The day of each peer (its status, else its last seen times), and the last minutes of the counters.
  async _fetch(day, counters) {
    const h = this._hass;
    if (!h?.callWS || this._busy) return;
    this._busy = true;
    const now = Date.now();
    const key = [...day, ...counters].join();
    const ask = async (ids, back) => {
      if (!ids.length) return {};
      const r = await h
        .callWS({
          type: "history/history_during_period",
          start_time: new Date(now - back).toISOString(),
          end_time: new Date(now).toISOString(),
          entity_ids: ids,
          minimal_response: true,
          no_attributes: true,
          significant_changes_only: false,
        })
        .catch(() => null);
      return Object.fromEntries(ids.map((id) => [id, (r?.[id] || []).map((x) => [(x.lu ?? x.lc) * 1000, x.s]).filter((x) => Number.isFinite(x[0]))]));
    };
    try {
      const [a, b] = await Promise.all([ask(day, VP_DAY), ask(counters, 15 * VP_MIN)]);
      this._past = { key, rows: { ...a, ...b }, at: now };
    } finally {
      this._busy = false;
    }
    this._tick();
  }

  _fmt(v, digits = 0) {
    try {
      return vpIntl(Intl.NumberFormat, this._lang(), { minimumFractionDigits: 0, maximumFractionDigits: digits }).format(v);
    } catch {
      return v.toFixed(digits);
    }
  }

  // "1.2 MB/s" as [value, unit], in the language's own units.
  _rateParts(rate) {
    const [k, unit] = rate >= 1e9 ? [1e9, "gigabyte"] : rate >= 1e6 ? [1e6, "megabyte"] : [1e3, "kilobyte"];
    const v = rate / k;
    const opts = { style: "unit", unit: `${unit}-per-second`, maximumFractionDigits: v < 10 ? 1 : 0 };
    try {
      const parts = vpIntl(Intl.NumberFormat, this._lang(), opts).formatToParts(v);
      return [parts.filter((p) => !["unit", "literal"].includes(p.type)).map((p) => p.value).join(""), parts.filter((p) => p.type === "unit").map((p) => p.value).join("")];
    } catch {
      return [this._fmt(v, 1), { gigabyte: "GB/s", megabyte: "MB/s", kilobyte: "kB/s" }[unit]];
    }
  }

  _rate(rate) {
    return this._rateParts(rate).join(" ");
  }

  // "2 hours ago", "in 6 days".
  _ago(t, now) {
    const s = (t - now) / 1000;
    const a = Math.abs(s);
    const [v, unit] = a < 60 ? [s, "second"] : a < 3600 ? [s / 60, "minute"] : a < 86400 ? [s / 3600, "hour"] : [s / 86400, "day"];
    // Down to the whole unit: 6.9 days left are 6 days.
    const n = Math.trunc(v) || (s < 0 ? -1 : 1);
    try {
      return vpIntl(Intl.RelativeTimeFormat, this._lang(), { numeric: "always" }).format(n, unit);
    } catch {
      return `${n} ${unit}`;
    }
  }

  // "14:12" today, "20 Dec 14:12" before, on Home Assistant's clock and in the profile's 12 or 24 h format.
  _clock(t, now) {
    const tz = rcZone(this._hass);
    const f = this._hass.locale?.time_format;
    const day = rcDayStart(t, tz) !== rcDayStart(now, tz) ? { day: "numeric", month: "short" } : {};
    const opts = { ...day, hour: "numeric", minute: "2-digit", ...(tz ? { timeZone: tz } : {}), ...(f === "12" ? { hour12: true } : f === "24" ? { hourCycle: "h23" } : {}) };
    try {
      return vpIntl(Intl.DateTimeFormat, this._lang(), opts).format(new Date(t));
    } catch {
      return vpIntl(Intl.DateTimeFormat, "en", { hour: "numeric", minute: "2-digit" }).format(new Date(t));
    }
  }

  // The alerts muted on this device: { <peer>: the time it was lost }, over once the peer is back.
  _muted() {
    try {
      return JSON.parse(localStorage.getItem(VP_STORE) || "{}");
    } catch {
      return this._mutedMem || {};
    }
  }

  _mute(id) {
    const all = { ...this._muted(), [id]: Date.now() };
    // Those of peers back since then go away.
    for (const p of this._items?.peers || []) if (p.state !== "lost") delete all[p.id];
    this._mutedMem = all;
    try {
      localStorage.setItem(VP_STORE, JSON.stringify(all));
    } catch {
      // Private browsing: kept for this page only.
    }
    this._again();
  }

  // The same states read again (a section unfolded, an alert muted).
  _again() {
    this._rev = (this._rev || 0) + 1;
    this._render();
  }

  // A counter's readings: the history, then those seen since.
  _counter(key, value, now) {
    if (value == null) return [];
    const l = ((this._live ||= {})[key] ||= []);
    if (!l.length || l.at(-1)[1] !== value) l.push([now, value]);
    while (l.length > 200) l.shift();
    return l;
  }

  _traffic(p, dir, now) {
    const h = this._hass;
    const direct = h.states[p[`${dir}Rate`]];
    if (direct) return vpGone(direct) ? null : vpBytes(direct.state, direct.attributes?.unit_of_measurement);
    if (p.attr) return vpRate(this._counter(`${p.id}/${dir}`, vpBytes(h.states[p.attr[0]]?.attributes?.[p.attr[1]]?.[`transfer_${dir}`], "B"), now), now);
    const st = h.states[p[dir]];
    if (!st) return null;
    const unit = st.attributes?.unit_of_measurement;
    const live = this._counter(p[dir], vpGone(st) ? null : vpBytes(st.state, unit), now);
    const at = this._past?.at ?? 0;
    const past = (this._past?.rows[p[dir]] || []).map(([t, s]) => [t, vpBytes(s === "unavailable" || s === "unknown" ? null : s, unit)]);
    return vpRate([...past, ...live.filter((r) => !past.length || r[0] >= at)], now);
  }

  _peer(p, now, muted) {
    const h = this._hass;
    const c = this._config;
    const min = (v, d) => Math.max(1, Number(v) || d) * VP_MIN;
    const timeout = min(c.timeout, 5);
    const grace = min(c.grace, 5);
    const up = h.states[p.up];
    const attr = p.attr ? h.states[p.attr[0]]?.attributes?.[p.attr[1]] : null;
    const seen = attr ? vpTime(attr.latest_handshake) : vpTime(h.states[p.seen]?.state);
    const kind = vpKind(p.name, p.model);
    const on = (id) => h.states[id]?.state === "on";
    const routes = String(h.states[p.routes]?.state ?? "");
    const exit = p.exit ?? routes.includes("0.0.0.0/0");
    let online = vpGone(up) ? null : (vpStatusRows([[0, up.state]])[0][1] ?? null);
    if (online == null && seen != null && (!p.up || vpGone(up) === false)) online = now - seen <= timeout;
    // A handshake that never happened, in a sensor that answers: not connected.
    if (online == null && attr) online = false;
    const watch = p.watch ?? (c.watch === "all" ? true : c.watch === "none" ? false : kind.awake || exit);
    // The day: from the status when there is one, else from the last seen times.
    const from = p.up || p.seen;
    const past = this._past?.rows[from];
    const day =
      from && past
        ? rcMemo((this._memo ||= {}), `day ${p.id}`, [past, h.states[from], Math.floor(now / VP_MIN), c], () => {
            const st = h.states[from];
            const rows = [...past, ...(st ? [[p.up ? Math.max(past.at(-1)?.[0] ?? 0, new Date(st.last_changed).getTime() || 0) : now, st.state]] : [])];
            return vpDay(p.up ? vpStatusRows(rows) : vpSeenRows(rows, timeout), now, { grace });
          })
        : null;
    // Since when it is away: the last handshake, else the drop in the history, else the status' last change.
    const since = online === false ? (seen ?? day?.since ?? (new Date(up?.last_changed).getTime() || null)) : null;
    const disabled = p.enabled && h.states[p.enabled]?.state === "off";
    const state = disabled ? "disabled" : online == null ? "unknown" : online ? "up" : watch && (since == null || now - since >= grace) ? "lost" : "asleep";
    const expires = on(p.eternal) ? null : vpTime(h.states[p.expires]?.state);
    const rx = state === "up" ? this._traffic(p, "rx", now) : null;
    const tx = state === "up" ? this._traffic(p, "tx", now) : null;
    return {
      ...kind,
      ...p,
      icon: p.icon || kind.icon,
      open: p.up || p.seen || p.attr?.[0],
      state,
      watch,
      exit,
      seen,
      since,
      day,
      rx,
      tx,
      rate: rx == null && tx == null ? null : (rx || 0) + (tx || 0),
      muted: state === "lost" && muted[p.id] != null && (since == null || muted[p.id] >= since),
      expires: expires != null && expires - now <= (Number(c.expiry_days) || 14) * VP_DAY ? expires : null,
      login: on(p.login),
      approval: on(p.approval),
      update: on(p.update),
      expiresId: p.expires,
      loginId: p.login,
      approvalId: p.approval,
      updateId: p.update,
    };
  }

  // The card's readings, again only when one of the peers' entities, the history or the quarter of a minute changes.
  _collect() {
    const h = this._hass;
    const found = this._found();
    const now = Date.now();
    const roles = ["up", "seen", "expires", "eternal", "update", "approval", "login", "rx", "tx", "rxRate", "txRate", "routes", "enabled"];
    const ids = [...new Set(found.flatMap((p) => [...roles.map((r) => p[r]), p.attr?.[0]]).filter(Boolean))];
    const day = [...new Set(found.map((p) => p.up || p.seen).filter((id) => id && h.states[id]))];
    const counters = [...new Set(found.flatMap((p) => ["rx", "tx"].map((d) => (p[`${d}Rate`] ? null : p[d]))).filter((id) => id && h.states[id]))];
    if (day.length && h.callWS && !this._busy && (this._past?.key !== [...day, ...counters].join() || now - this._past.at >= VP_REFRESH)) this._fetch(day, counters);
    return rcMemo((this._memo ||= {}), "model", [this._config, found, this._past, this._rev, this._lang(), Math.floor(now / VP_TICK), ...ids.map((id) => h.states[id])], () => this._model(found, now));
  }

  _model(found, now) {
    const muted = this._muted();
    const all = found.map((p) => this._peer(p, now, muted));
    const peers = all.filter((p) => p.state !== "disabled");
    const up = peers.filter((p) => p.state === "up");
    const lost = peers.filter((p) => p.state === "lost");
    const loud = lost.filter((p) => !p.muted);
    const keys = peers.filter((p) => p.expires != null || p.login || p.approval).sort((a, b) => (a.expires ?? 0) - (b.expires ?? 0));
    const updates = this._config.show_updates === false ? [] : peers.filter((p) => p.update);
    const nets = [...new Set(all.map((p) => p.net))]
      .map((net) => {
        const list = peers.filter((p) => p.net === net);
        return { net, name: VP_NAMES[net] || (net === "other" ? this._t("others") : net), peers: all.filter((p) => p.net === net), total: list.length, up: list.filter((p) => p.state === "up").length, lost: list.some((p) => p.state === "lost" && !p.muted) };
      })
      .sort((a, b) => b.total - a.total || (a.name < b.name ? -1 : 1));
    const sum = (k) => (peers.some((p) => p[k] != null) ? peers.reduce((a, p) => a + (p[k] || 0), 0) : null);
    // A peer known for an hour does not weigh as much as one known all day.
    const watched = peers.filter((p) => p.watch && p.day);
    const days = watched.length ? { share: watched.reduce((a, p) => a + p.day.share * p.day.known, 0) / watched.reduce((a, p) => a + p.day.known, 0), drops: watched.reduce((a, p) => a + p.day.drops, 0) } : null;
    let state;
    if (!all.length) state = "none";
    else if (peers.every((p) => p.state === "unknown")) state = "offline";
    else if (loud.length) state = "lost";
    else if (keys.length) state = "attention";
    else state = up.length === peers.length ? "all" : "ok";
    return { none: state === "none", state, name: this._config.title || this._t("title"), peers, up, lost, loud, keys, updates, nets, rx: sum("rx"), tx: sum("tx"), days, now };
  }

  _dark() {
    return !!this._hass.themes?.darkMode;
  }

  // The banner's night: forced by `illustration_theme`, else Home Assistant's dark theme alone.
  _night() {
    const theme = this._config.illustration_theme;
    if (theme === "night" || theme === "day") return theme === "night";
    return this._dark();
  }

  _animate() {
    if (this._config.animations === false) return false;
    try {
      return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return true;
    }
  }

  // Unique per card: the SVG ids of several cards on one page never clash.
  _id() {
    this._uid ||= Math.random().toString(36).slice(2, 8);
    return this._uid;
  }

  // The illustrated header: the badge (in the state's colour), the title and `sub` at the left, the scene at the right,
  // a 10 px strip of earth edge to edge.
  _banner(m, sub, pill = "") {
    const nav = this._config.navigation_path;
    const night = this._night();
    const scene = vpScene({ night, alert: m.state === "lost", live: m.up.length > 0, animate: this._animate(), uid: this._id() });
    const chip = pill ? `<span class="bpill" title="${rcEsc(pill)}" aria-label="${rcEsc(pill)}"><span class="bdot"></span><span class="bpt">${rcEsc(pill)}</span></span>` : "";
    return `
      <div class="banner${night ? " night" : ""}">
        <svg class="hills" viewBox="0 0 380 80" preserveAspectRatio="none" aria-hidden="true">${vpBack(night, this._id())}</svg>
        <div class="head${nav ? " nav" : ""}"${nav ? ' role="link" tabindex="0"' : ""}>
          <div class="badge"><ha-icon icon="mdi:vpn"></ha-icon></div>
          <div class="tt"><div class="trow"><div class="title">${rcEsc(m.name)}</div>${chip}</div>${sub}</div>
        </div>
        <svg class="room" viewBox="0 0 230 80" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${scene}</svg>
        <div class="ground"></div>
      </div>`;
  }

  // A pill on a line of its own leaves it for a moment to be measured: the card keeps the height it had before the
  // drawing meanwhile, or a page scrolled to its end would move up.
  _fitPill() {
    const { style } = this;
    if (style) style.minHeight = `${this._fitHeight || 0}px`;
    // The mini card's zoom button takes its room on the title's row: there before the pill is measured.
    this._addZoom?.();
    this._measurePill();
    if (!style) return;
    style.minHeight = "";
    this._fitHeight = this.offsetHeight;
  }

  // The status pill's place, on the banner and on the classic header (see vpPlacePill).
  _measurePill() {
    for (const row of this.shadowRoot?.querySelectorAll?.(".trow") || []) {
      const banner = row.closest(".banner");
      vpPlacePill(banner || row.closest(".head"), row, banner?.querySelector(".ground"));
    }
  }

  _status(m) {
    if (m.state === "lost") return this._t("st_lost", { n: this._fmt(m.loud.length) });
    return this._t(`st_${m.state === "none" ? "offline" : m.state}`);
  }

  _sub(m) {
    if (m.none || m.state === "offline") return "";
    return this._t("online_of", { n: this._fmt(m.up.length), m: this._fmt(m.peers.length) });
  }

  // The line under a peer's name, and its colour.
  _line(p, now) {
    if (p.state === "disabled") return [this._t("p_disabled"), "grey"];
    if (p.state === "unknown") return [this._t("p_unknown"), "grey"];
    if (p.state === "lost") return [p.since == null ? this._t("p_lost") : this._t("lost_at", { t: this._clock(p.since, now) }), "red"];
    if (p.state === "asleep") return [p.kind === "phone" || p.kind === "computer" ? this._t("p_asleep") : this._t("p_away"), "grey"];
    if (p.exit) return [this._t("p_exit"), "violet"];
    return null;
  }

  // The plan: home at the left, a tunnel to each node, its width from the traffic; a lost one is dashed and cut.
  _plan(m) {
    if (this._config.show_plan === false) return "";
    const nodes = vpNodes(m.peers, Math.min(20, Math.max(2, Number(this._config.max_nodes) || 7)));
    const step = VP_NODE + VP_GAP;
    const inner = nodes.length * step - VP_GAP;
    const H = Math.max(inner, VP_HOME);
    const top = (H - inner) / 2;
    const cy = H / 2;
    const move = this._animate();
    const lines = [];
    const cuts = [];
    const tiles = nodes.map((n, i) => {
      const one = n.peers.length === 1 ? n.peers[0] : null;
      const y = top + i * step + VP_NODE / 2;
      const up = n.peers.filter((p) => p.state === "up").length;
      const lost = n.peers[0].state === "lost";
      const rate = n.peers.reduce((a, p) => a + (p.rate || 0), 0);
      let [text, tone] = one ? (this._line(one, m.now) ?? ["", "green"]) : lost ? [this._t("p_lost"), "red"] : up ? ["", "green"] : [this._t("p_asleep"), "grey"];
      if (!text) text = rate >= 1e3 ? this._rate(rate) : !one && up < n.peers.length ? this._t("online_of", { n: this._fmt(up), m: this._fmt(n.peers.length) }) : n.net && m.nets.length > 1 ? VP_NAMES[n.net] || n.net : this._t("p_online");
      const d = `M0 ${cy}C46 ${cy} 40 ${y} 100 ${y}`;
      lines.push(`<path class="tn0 t-${tone}${up ? "" : " cut"}" d="${d}" stroke-width="${(up ? vpWidth(rate) : 2.5).toFixed(1)}"/>`);
      if (up && rate > 1e4 && move) lines.push(`<path class="run" d="${d}"><animate attributeName="stroke-dashoffset" values="16;0" dur="${VP_LOOP}s" repeatCount="indefinite"/></path>`);
      // The cut, halfway along the curve.
      if (lost) cuts.push(`<span class="cutm" style="left:43.8%;top:${((cy + y) / 2).toFixed(1)}px"><ha-icon icon="mdi:close"></ha-icon></span>`);
      const kind = ["phone", "computer", "server"].includes(n.kind) ? n.kind : "device";
      const name = one ? one.name : this._tn(`k_${kind}`, n.peers.length, { n: this._fmt(n.peers.length) });
      const icon = one ? (lost && one.kind === "site" ? "mdi:home-alert-outline" : one.icon) : n.kind === "other" ? "mdi:lan-connect" : n.peers[0].icon;
      return `<button class="nd t-${tone}${lost ? " bad" : ""}" ${one?.open ? `data-id="${rcEsc(one.open)}"` : "data-list"}><ha-icon icon="${rcEsc(icon)}"></ha-icon><span class="px"><span class="cn">${rcEsc(name)}</span><span class="cs">${rcEsc(text)}</span></span></button>`;
    });
    const u = `vp${this._id()}h`;
    const home = `<svg viewBox="0 0 76 54" aria-hidden="true"><defs>${vpHouseDefs(u)}</defs>${vpHouse(u, 8, 54, 0.068)}</svg>`;
    return `<div class="plan" style="height:${H}px"><div class="home" style="height:${VP_HOME}px">${home}<b>${rcEsc(this._t("home"))}</b><span class="mut">${rcEsc(this._tn("tunnels", m.up.length, { n: this._fmt(m.up.length) }))}</span></div>
      <div class="links"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true">${lines.join("")}</svg>${cuts.join("")}</div><div class="nds" style="gap:${VP_GAP}px">${tiles.join("")}</div></div>`;
  }

  // Three figures: online, received and sent; without any counter, the day.
  _figures(m) {
    const fig = (name, value, unit, tone = "") => `<div class="k"><span class="mut">${rcEsc(name)}</span><b${tone ? ` class="t-${tone} c"` : ""}>${rcEsc(value)}${unit ? ` <small>${rcEsc(unit)}</small>` : ""}</b></div>`;
    const out = [fig(this._t("online"), this._fmt(m.up.length), this._t("of_n", { n: this._fmt(m.peers.length) }))];
    if (m.rx != null) out.push(fig(this._t("received"), ...this._rateParts(m.rx), "green"));
    if (m.tx != null) out.push(fig(this._t("sent"), ...this._rateParts(m.tx), "blue"));
    if (out.length === 1 && m.days) out.push(fig(this._t("up_day"), this._fmt(m.days.share * 100, 1), "%"), fig(this._t("drops"), this._fmt(m.days.drops), "24 h", m.days.drops ? "amber" : ""));
    return out.length > 1 ? `<div class="b3">${out.join("")}</div>` : "";
  }

  // One plain tile: a tinted pastille, the name in bold, the state line in its colour.
  _tile(icon, name, state, tone, id, end = "", wide = false) {
    const inner = `<span class="ci"><ha-icon icon="${rcEsc(icon)}"></ha-icon></span><span class="cx"><span class="cn">${rcEsc(name)}</span><span class="cs">${rcEsc(state)}</span></span>`;
    return `<div class="ct t-${tone}${wide ? " wide" : ""}">${id ? `<button class="cb" data-id="${rcEsc(id)}">${inner}</button>` : inner}${end}</div>`;
  }

  // What to look at: the peers lost, the keys to renew, the logins and approvals waiting, the clients to update.
  _alerts(m) {
    const out = [];
    for (const p of m.lost) {
      const text = p.since == null ? this._t("p_lost") : `${this._line(p, m.now)[0]} · ${this._ago(p.since, m.now)}`;
      out.push(this._tile(p.kind === "site" ? "mdi:home-alert-outline" : "mdi:lan-disconnect", p.name, text, "red", p.open, p.muted ? `<span class="mut">${rcEsc(this._t("muted"))}</span>` : `<button class="btn" data-mute="${rcEsc(p.id)}">${rcEsc(this._t("mute"))}</button>`));
    }
    for (const p of m.keys) {
      const [text, id] = p.approval ? [this._t("a_approval"), p.approvalId] : p.login ? [this._t("a_login"), p.loginId] : [this._t(p.expires <= m.now ? "a_expired" : "a_expires", { d: this._ago(p.expires, m.now) }), p.expiresId];
      // The network's own console, when the integration gives its address.
      const link = /^https?:\/\//.test(p.url || "") ? `<a class="btn" href="${rcEsc(p.url)}" target="_blank" rel="noopener noreferrer">${rcEsc(this._t(p.approval ? "open" : "renew"))}</a>` : "";
      out.push(this._tile(p.approval ? "mdi:account-clock-outline" : "mdi:key-alert-outline", p.name, text, "amber", id || p.open, link));
    }
    if (m.updates.length) out.push(this._tile("mdi:update", this._tn("updates", m.updates.length, { n: this._fmt(m.updates.length) }), m.updates.map((p) => p.name).join(", "), "blue", m.updates.length === 1 ? m.updates[0].updateId : null));
    const n = m.lost.length + m.keys.length + (m.updates.length ? 1 : 0);
    return out.length ? `<div class="sec"><div class="sh"><span class="sl">${rcEsc(this._t("look_at"))}</span><span class="sr">${rcEsc(this._fmt(n))}</span></div><div class="stack">${out.join("")}</div></div>` : "";
  }

  // A foldable section: its header, and `body()` once open. `key` is its option (folded, open or none).
  _fold(key, title, right, body) {
    const mode = this._config[key];
    if (mode === "none") return "";
    const open = this[`_open_${key}`] ?? mode === "open";
    return `<div class="sec"><button class="fold" data-fold="${key}" data-k="${key}" aria-expanded="${open}"><span class="sl">${rcEsc(title)}</span><span class="sr"><span class="srt">${rcEsc(right)}</span><ha-icon icon="${open ? "mdi:chevron-down" : "mdi:chevron-right"}"></ha-icon></span></button>${open ? body() : ""}</div>`;
  }

  // The last 24 hours: one strip of half hours per peer, the lost ones then the least available first.
  _dayHtml(m) {
    const list = m.peers.filter((p) => p.day).sort((a, b) => (b.state === "lost") - (a.state === "lost") || b.watch - a.watch || a.day.share - b.day.share);
    if (!list.length) return "";
    const right = m.days ? `${this._t("up_share", { n: this._fmt(m.days.share * 100, 1) })} · ${this._tn("drops_n", m.days.drops, { n: this._fmt(m.days.drops) })}` : "";
    return this._fold("history", this._t("last_day"), right, () => {
      const strip = (p) => {
        const cells = { up: "", down: "", none: "" };
        for (const [i, s] of p.day.slots.entries()) cells[s] += `M${i + 0.06} 0h.880v1h-.880z`;
        return `<svg class="strip" viewBox="0 0 48 1" preserveAspectRatio="none" aria-hidden="true"><path class="s-up" d="${cells.up}"/><path class="${p.watch ? "s-down" : "s-away"}" d="${cells.down}"/><path class="s-none" d="${cells.none}"/></svg>`;
      };
      const rows = list.map((p) => {
        // A share that rounds to 100 with a drop in it would hide it.
        const pc = p.day.drops ? Math.min(99.9, p.day.share * 100) : 100;
        return `<button class="dr${p.state === "lost" ? " bad" : ""}" ${p.open ? `data-id="${rcEsc(p.open)}"` : ""}><span class="cn">${rcEsc(p.name)}</span>${strip(p)}<b>${p.watch ? `${rcEsc(this._fmt(pc, 1))} %` : "–"}</b></button>`;
      });
      const key = (cls, k) => `<span><i class="${cls}"></i>${rcEsc(this._t(k))}</span>`;
      return `<div class="days">${rows.join("")}<div class="axis"><span>${rcEsc(this._clock(m.now - VP_DAY + VP_MIN, m.now - VP_DAY))}</span><span>${rcEsc(this._t("now"))}</span></div><div class="legend">${key("s-up", "l_up")}${key("s-away", "p_asleep")}${key("s-down", "l_down")}</div></div>`;
    });
  }

  // The networks, one after the other: every peer, its last handshake, its traffic.
  _netsHtml(m) {
    return this._fold("list", this._t("networks"), m.nets.map((n) => n.name).join(" · "), () =>
      m.nets
        .map((n) => {
          const tiles = n.peers.map((p) => {
            const [text, tone] = this._line(p, m.now) ?? [p.net === "wireguard" && p.seen != null ? this._t("handshake", { d: this._ago(p.seen, m.now) }) : this._t("p_online"), "green"];
            const traffic = p.rate != null ? `<span class="io"><span class="t-green c">↓ ${rcEsc(this._rate(p.rx || 0))}</span><span class="t-blue c">↑ ${rcEsc(this._rate(p.tx || 0))}</span></span>` : "";
            return this._tile(p.icon, p.name, text, tone, p.open, traffic, n.peers.some((x) => x.rate != null));
          });
          return `<div class="nh"><b>${rcEsc(n.name)}</b><span class="mut">${rcEsc(this._t("online_of", { n: this._fmt(n.up), m: this._fmt(n.total) }))}</span></div><div class="cg">${tiles.join("")}</div>`;
        })
        .join(""),
    );
  }

  _draw(m) {
    const c = this._config;
    if (!this._changed(this._parts(m))) return;
    const status = this._status(m);
    const sub = this._sub(m);
    const subHtml = c.show_subtitle !== false && sub ? `<div class="subt">${rcEsc(sub)}</div>` : "";
    const head =
      c.illustration !== false
        ? this._banner(m, subHtml, m.none ? "" : status)
        : `<div class="head${c.navigation_path ? " nav" : ""}"${c.navigation_path ? ' role="link" tabindex="0"' : ""}>
            <div class="badge"><ha-icon icon="mdi:vpn"></ha-icon></div>
            <div class="tt"><div class="trow"><div class="title">${rcEsc(m.name)}</div>${m.none ? "" : `<span class="pill" title="${rcEsc(status)}" aria-label="${rcEsc(status)}"><span class="pt">${rcEsc(status)}</span></span>`}</div>${subHtml}</div>
          </div>`;
    const body = m.none || m.state === "offline" ? `<div class="hint">${rcEsc(this._t(m.none ? "no_peer" : "offline_hint"))}</div>` : this._plan(m) + this._figures(m) + this._alerts(m) + this._dayHtml(m) + this._netsHtml(m);
    this._paint(m.state, head + body, "", this._dark() ? " dk" : "");
    this._fitPill();
  }

  // What the card shows, for redrawing only when it changes: minutes and rounded traffic, not milliseconds and bytes.
  _parts(m) {
    const min = (t) => (t == null ? null : Math.floor((m.now - t) / VP_MIN));
    const round = (v) => (v == null ? null : Number(v.toPrecision(2)));
    return [m.state, m.name, m.peers.map((p) => [p.id, p.name, p.net, p.state, p.exit, p.muted, min(p.since), min(p.seen), round(p.rx), round(p.tx), min(p.expires), p.login, p.approval, p.update, p.day?.slots.join(""), p.day?.drops]), m.nets.map((n) => n.peers.length), this._open_history, this._open_list, this._night(), this._dark()];
  }

  _bindAfter(root) {
    const on = (sel, fn) => {
      for (const b of root.querySelectorAll(sel) || []) b.addEventListener("click", () => fn(b.dataset));
    };
    on("[data-id]", (d) => rcMoreInfo(this, d.id));
    on("[data-mute]", (d) => this._mute(d.mute));
    on("[data-fold]", ({ fold }) => {
      this[`_open_${fold}`] = !(this[`_open_${fold}`] ?? this._config[fold] === "open");
      this._render();
    });
    // A group on the plan: its peers are in the networks.
    on("[data-list]", () => {
      this._open_list = true;
      this._render();
    });
  }

  static styles = `
    ha-card { --c: var(--rc-idle); --green: #2f9e44; --amber: #e67700; --blue: #1c7ed6; --red: #e03131; --violet: #7048e8; }
    ha-card.dk { --green: #40c057; --amber: #ff922b; --blue: #4dabf7; --red: #ff6b6b; --violet: #9775fa; }
    ha-card.lvl-all, ha-card.lvl-ok { --c: var(--green); }
    ha-card.lvl-attention { --c: var(--amber); }
    ha-card.lvl-lost { --c: var(--red); }
    .tt { flex: 1 1 0; min-width: 5ch; display: flex; flex-direction: column; }
    .tt .title { flex: none; }
    .subt { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    :host([hide-title]) .head .tt { visibility: hidden; }
    .hint { margin-top: 10px; border-radius: 10px; padding: 10px 12px; font-size: 13px; color: var(--secondary-text-color); background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .mut { font-size: 12px; color: var(--secondary-text-color); }
    .t-green { --t: var(--green); } .t-amber { --t: var(--amber); } .t-blue { --t: var(--blue); } .t-red { --t: var(--red); } .t-violet { --t: var(--violet); } .t-grey { --t: var(--rc-idle); }
    .c { color: color-mix(in srgb, var(--t) 75%, var(--primary-text-color)); }
    /* The plan: home, the tunnels, the nodes. */
    .plan { display: grid; grid-template-columns: 104px minmax(34px, 1fr) minmax(0, 158px); align-items: center; margin-top: 12px; }
    .home { box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 0 6px; border-radius: 10px; text-align: center; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .home svg { width: 70px; height: 50px; } .home b { font-size: 13.5px; color: var(--primary-text-color); } .home .mut { font-size: 11.5px; line-height: 1.2; }
    .links { position: relative; height: 100%; } .links svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
    .links path { fill: none; vector-effect: non-scaling-stroke; }
    .tn0 { stroke: color-mix(in srgb, var(--t) 62%, var(--ha-card-background, var(--card-background-color, #fff))); }
    .tn0.cut { stroke: var(--t); stroke-dasharray: 3 6; stroke-linecap: round; }
    .run { stroke: var(--ha-card-background, var(--card-background-color, #fff)); stroke-width: 1.6; stroke-dasharray: 4 12; stroke-linecap: round; opacity: .9; }
    .cutm { position: absolute; width: 20px; height: 20px; margin: -10px 0 0 -10px; box-sizing: border-box; border-radius: 50%; display: grid; place-items: center; color: var(--red); border: 1.8px solid var(--red);
            background: var(--ha-card-background, var(--card-background-color, #fff)); }
    .cutm ha-icon { --mdc-icon-size: 13px; }
    .nds { display: flex; flex-direction: column; min-width: 0; }
    .nd { all: unset; cursor: pointer; box-sizing: border-box; height: 42px; min-width: 0; display: flex; align-items: center; gap: 8px; padding: 0 9px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .nd ha-icon { flex: none; --mdc-icon-size: 20px; color: var(--t); }
    .nd .cn { font-size: 12.5px; line-height: 1.25; } .nd .cs { font-size: 11.5px; margin-top: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .nd.bad { box-shadow: inset 0 0 0 1.5px var(--red); }
    .b3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(86px, 1fr)); gap: 8px; margin-top: 12px; }
    .k { min-width: 0; padding: 9px 10px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .k b { display: block; margin-top: 1px; font-size: 19px; letter-spacing: -.01em; white-space: nowrap; } .k b:not(.c) { color: var(--primary-text-color); }
    .k small, .mk small { font-size: 12px; font-weight: 500; letter-spacing: 0; color: var(--secondary-text-color); }
    /* Tiles: calm, 10 px, a tinted pastille, the name in bold, the state line in its colour. */
    .stack { display: flex; flex-direction: column; gap: 8px; }
    .cg { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 150px), 1fr)); gap: 8px; }
    .ct { min-width: 0; box-sizing: border-box; display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .ct.wide { grid-column: 1 / -1; }
    .cb { all: unset; cursor: pointer; flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; }
    .cb:focus-visible, .btn:focus-visible, .nd:focus-visible, .dr:focus-visible, .fold:focus-visible, .mk:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
    .ci { flex: none; width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; color: var(--t); background: color-mix(in srgb, var(--t) 16%, transparent); }
    .ci ha-icon { --mdc-icon-size: 18px; }
    .cx, .px { display: flex; flex-direction: column; min-width: 0; flex: 1; }
    .cn { font-size: 13px; font-weight: 600; color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cs { font-size: 12px; font-weight: 500; margin-top: 1px; color: color-mix(in srgb, var(--t) 70%, var(--primary-text-color)); overflow-wrap: anywhere; }
    .io { flex: none; display: flex; flex-direction: column; align-items: flex-end; font-size: 11.5px; font-weight: 600; line-height: 1.4; white-space: nowrap; }
    .nh { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin: 10px 2px 6px; } .nh b { font-size: 13px; color: var(--primary-text-color); }
    /* Sections. */
    .sec { margin-top: 12px; }
    .sh { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 0 2px 8px; }
    .sl { flex: none; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--secondary-text-color); }
    .sr { min-width: 0; display: inline-flex; align-items: center; gap: 4px; font-size: 12px; font-weight: 500; color: var(--secondary-text-color); }
    .srt { min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; } .sr ha-icon { flex: none; --mdc-icon-size: 18px; }
    .fold { all: unset; cursor: pointer; display: flex; justify-content: space-between; align-items: center; gap: 8px; width: calc(100% - 4px); min-height: 28px; margin: 0 2px; border-radius: 6px; }
    /* The last 24 hours. */
    .days { display: flex; flex-direction: column; gap: 7px; margin-top: 6px; }
    .dr { all: unset; cursor: pointer; display: grid; grid-template-columns: minmax(0, 92px) minmax(0, 1fr) 46px; align-items: center; gap: 8px; border-radius: 4px; }
    .dr .cn { font-size: 12px; } .dr b { font-size: 12px; text-align: right; white-space: nowrap; color: var(--primary-text-color); } .dr.bad .cn { color: color-mix(in srgb, var(--red) 80%, var(--primary-text-color)); }
    .strip { display: block; width: 100%; height: 14px; }
    .s-up { fill: color-mix(in srgb, var(--green) 62%, var(--ha-card-background, var(--card-background-color, #fff))); } .s-down { fill: var(--red); }
    .s-away { fill: color-mix(in srgb, var(--primary-text-color) 24%, transparent); } .s-none { fill: color-mix(in srgb, var(--primary-text-color) 8%, transparent); }
    .axis { display: flex; justify-content: space-between; margin: -2px 54px 0 min(100px, 40%); font-size: 11px; color: var(--secondary-text-color); }
    .legend { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 11.5px; color: var(--secondary-text-color); } .legend span { display: inline-flex; align-items: center; gap: 5px; }
    .legend i { width: 8px; height: 8px; border-radius: 50%; } .legend .s-up { background: var(--green); } .legend .s-down { background: var(--red); } .legend .s-away { background: color-mix(in srgb, var(--primary-text-color) 30%, transparent); }
    /* Actions: outlined, never filled. */
    .btn { all: unset; flex: none; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; min-height: 34px; padding: 0 12px; box-sizing: border-box; border-radius: 999px;
           font-size: 12px; font-weight: 500; color: var(--primary-text-color); background: transparent; white-space: nowrap;
           border: 1px solid color-mix(in srgb, var(--primary-text-color) 18%, transparent); }
    .btn:hover { background: color-mix(in srgb, var(--c) 8%, transparent); }
    /* Illustrated header (banner): 90 px, edge to edge, the title on the sky at the left, the scene at the right, a
       10 px strip at the bottom. The badge's icon is in the state's colour, grey when idle. */
    .banner { position: relative; display: flex; height: 90px; margin: -12px -12px 0; overflow: hidden; background: linear-gradient(#d6e6f8, #eff6fd);
              --bt: #0d2a45; --bs: #35536f; --ic: color-mix(in srgb, var(--c) 85%, #10283f); --sw: min(230px, 60%); }
    .banner.night { background: linear-gradient(#121b30, #22304c); --bt: #fff; --bs: rgba(255,255,255,.82); --ic: color-mix(in srgb, var(--c) 72%, #fff); }
    .lvl-offline .banner, .lvl-none .banner { --ic: #6b7680; }
    .lvl-offline .banner.night, .lvl-none .banner.night { --ic: #a7b0b8; }
    .banner .hills { position: absolute; left: 0; right: 0; bottom: 10px; width: 100%; height: calc(80px * var(--sk, 1)); }
    .banner .head { position: relative; z-index: 1; flex: 1; min-width: 0; height: 66px; box-sizing: border-box;
                    padding: 0 calc(var(--sw) + 4px) 0 14px; flex-wrap: nowrap; }
    .banner .head::after { content: none; }
    .banner .badge { position: relative; color: var(--ic); background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px rgba(13,42,69,.12); }
    .banner.night .badge { background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
    .banner .title { color: var(--bt); }
    .banner .subt { color: var(--bs); font-size: 13px; }
    .banner .room { position: absolute; right: 0; bottom: 10px; width: var(--sw); height: calc(80px * var(--sk, 1)); }
    .banner .ground { position: absolute; left: 0; right: 0; bottom: 0; height: 10px; background: #8f6a48; box-shadow: inset 0 1px 0 #7d5b3c; }
    .banner.night .ground { background: #2a2018; box-shadow: inset 0 1px 0 #211913; }
    /* The mini card's expand / collapse button: 24 px, frosted, 5 px from the banner's top right corner. */
    .banner .zoom { position: absolute; z-index: 2; top: 5px; right: 5px; width: 24px; height: 24px; margin: 0; color: #33506b;
                    background: rgba(255,255,255,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); backdrop-filter: blur(4px); }
    .banner.night .zoom { color: #fff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
    .banner .zoom:hover { background: rgba(255,255,255,.75); color: #33506b; }
    .banner.night .zoom:hover { background: rgba(255,255,255,.22); color: #fff; }
    .banner .tt { min-width: 0; flex: 1 1 auto; }
    /* Status pill right after the title (see vpPlacePill). */
    .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .trow > .title { flex: 0 1 auto; min-width: 0; }
    .trow > .bpill, .trow > .pill { flex: none; max-width: none; }
    :host([hide-title]) .trow .title { visibility: hidden; }
    .head:has(.trow) { flex-wrap: nowrap; }
    .head:has(.trow)::after { content: none; }
    .bpill { display: inline-flex; align-items: center; gap: 4px; min-width: 0; box-sizing: border-box; overflow: hidden;
             white-space: nowrap; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; line-height: 16px;
             background: color-mix(in srgb, var(--c) 18%, rgba(255,255,255,.78)); color: color-mix(in srgb, var(--c) 45%, #0d2a45); }
    .banner.night .bpill { background: color-mix(in srgb, var(--c) 30%, rgba(8,18,38,.55)); color: color-mix(in srgb, var(--c) 35%, #ffffff); }
    .bdot { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
    .bpt { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    [data-wrap] .trow { display: contents; }
    [data-wrap] .trow > .bpill, [data-wrap] .trow > .pill { order: 9; align-self: flex-start; max-width: 100%; margin-top: 3px; }
    .banner[data-wrap] .trow > .bpill { max-width: calc(100cqw - 80px); }
    [data-wrap] .subt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    [data-dot] .bpill { padding: 0; background: none; }
    [data-dot] .bpt, [data-dot] .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    [data-dot] .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
    [data-dot] .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    @container (max-width: 200px) {
      .bpill { padding: 0; background: none; }
      .bpt, .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
      .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    }
    ha-card.alone { padding-bottom: 0; }
    /* The mini card: the banner, then up to three networks. */
    .m3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(86px, 1fr)); gap: 8px; margin-top: 10px; }
    .mk { all: unset; cursor: pointer; box-sizing: border-box; min-width: 0; padding: 8px 10px; border-radius: 10px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .mk .mn { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--secondary-text-color); }
    .mk .mn span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .mk .mn::before { content: ""; flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--p); }
    .mk b { display: block; margin-top: 1px; font-size: 17px; letter-spacing: -.01em; white-space: nowrap; color: var(--primary-text-color); }
    .mk .cs { display: block; font-weight: 600; margin-top: 0; }
    /* Narrower cards: the scene is drawn smaller (75 %, 62 %, then 50 % of its height, its left part cropped). */
    @container (max-width: 420px) { .banner { --sw: 172px; --sk: .75; } }
    @container (max-width: 340px) { .banner { --sw: 129px; --sk: .62; } .plan { grid-template-columns: 78px minmax(26px, 1fr) minmax(0, 150px); } .home svg { width: 56px; height: 40px; } }
    @container (max-width: 260px) { .banner { --sw: 80px; --sk: .5; } .plan { grid-template-columns: 58px minmax(20px, 1fr) minmax(0, 122px); } .home svg { width: 44px; height: 32px; } .dr { grid-template-columns: minmax(0, 66px) minmax(0, 1fr) 44px; } .nd { padding: 0 6px; gap: 6px; } }
  `;
}

// ── Editor ───────────────────────────────────────────────────────────────────
const vpSelect = (lang, name, values, prefix = name) => ({ name, selector: { select: { mode: "dropdown", options: values.map((value) => ({ value, label: rcT(VP_I18N, lang, `ed_${prefix}_${value}`) })) } } });
const vpNumberField = (name, min, max, unit) => ({ name, selector: { number: { min, max, step: 1, mode: "box", ...(unit ? { unit_of_measurement: unit } : {}) } } });
const vpSchema = (booleans) => (lang) => [
  { name: "networks", selector: { select: { multiple: true, mode: "list", options: Object.entries(VP_NAMES).map(([value, label]) => ({ value, label })) } } },
  { name: "exclude", selector: { device: { multiple: true } } },
  vpSelect(lang, "watch", ["auto", "all", "none"]),
  { name: "title", selector: { text: {} } },
  { name: "navigation_path", selector: { navigation: {} } },
  vpNumberField("max_nodes", 2, 20),
  vpNumberField("timeout", 1, 1440, "min"),
  vpNumberField("grace", 1, 1440, "min"),
  { name: "expiry_days", selector: { number: { min: 1, max: 180, step: 1, mode: "box" } } },
  vpSelect(lang, "history", ["folded", "open", "none"], "fold"),
  vpSelect(lang, "list", ["folded", "open", "none"], "fold"),
  ...rcBooleans(...booleans),
  vpSelect(lang, "illustration_theme", ["auto", "day", "night"]),
  ...rcAdvanced(VP_I18N, lang, "language"),
];

const VP_HELPERS = ["networks", "exclude", "watch", "max_nodes", "timeout", "grace", "expiry_days", "zoom", "language"];

const VpnCardEditor = rcEditor({
  card: VpnCard,
  helpers: VP_HELPERS,
  schema: vpSchema(["show_title", "show_subtitle", "show_plan", "show_updates", "illustration", "animations"]),
});

rcRegister(VpnCard, VpnCardEditor, "VPN Card", "The VPN peers, illustrated: the tunnels from home, the traffic, the sites lost, the keys to renew and the last 24 hours");

// ── Mini card ────────────────────────────────────────────────────────────────
// The state of the VPNs, and how many peers are online in each network (three at most). The zoom button opens the full
// card.
class VpnMiniCard extends rcMini(VpnCard, "vpn-mini-card", "") {
  getCardSize() {
    return this._zoomed ? super.getCardSize() : 2;
  }

  _drawMini(m) {
    if (!this._changed(["mini", ...this._parts(m)])) return;
    const c = this._config;
    const status = m.none ? "" : this._status(m);
    // A lost peer by its name, when it is the only one.
    const sub = m.none ? this._t("no_peer") : m.loud.length === 1 ? `${m.loud[0].name} · ${this._line(m.loud[0], m.now)[0]}` : this._sub(m);
    const chips = m.state === "offline" ? "" : m.nets.slice(0, 3).map((n) => `<button class="mk" style="--p:var(--${n.lost ? "red" : n.up ? "green" : "rc-idle"})" data-zoom><span class="mn"><span>${rcEsc(n.name)}</span></span><b>${rcEsc(this._fmt(n.up))} <small>${rcEsc(this._t("of_n", { n: this._fmt(n.total) }))}</small></b></button>`).join("");
    const row = chips ? `<div class="m3">${chips}</div>` : "";
    const dk = this._dark() ? " dk" : "";
    if (c.illustration !== false) this._paint(m.state, this._banner(m, c.show_subtitle !== false && sub ? `<div class="subt">${rcEsc(sub)}</div>` : "", status) + row, "", `${dk}${row ? "" : " alone"}`);
    else {
      this._paintMini({ level: m.state, icon: "mdi:vpn", status, chips: c.show_subtitle === false || !sub ? "" : `<span class="mut">${rcEsc(sub)}</span>`, cls: dk, bindChips: false, title: m.name });
      if (row) this.shadowRoot.querySelector("ha-card")?.insertAdjacentHTML?.("beforeend", row);
      this._bindAfter(this.shadowRoot);
    }
    this._fitPill();
  }

  _bindAfter(root) {
    super._bindAfter(root);
    // A network: the full card, its list open.
    for (const b of root.querySelectorAll("[data-zoom]") || [])
      b.addEventListener("click", () => {
        this._zoomed = true;
        this._open_list = true;
        this._sig = null;
        this._render();
      });
  }
}

const VpnMiniCardEditor = rcEditor({
  card: VpnMiniCard,
  helpers: VP_HELPERS,
  schema: vpSchema(["show_title", "show_subtitle", "show_plan", "show_updates", "illustration", "animations", "zoom"]),
});

rcRegister(VpnMiniCard, VpnMiniCardEditor, "VPN Mini Card", "The VPNs at a glance: how many peers are online in each network, with a zoom to the full card");
