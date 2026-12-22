// ── VPN ──────────────────────────────────────────────────────────────────────
// The peers of the VPNs: which entity plays which role, online or not, the traffic, the last 24 hours and the plan of
// the tunnels. Pure functions, shared by the full and the mini card, and read by the tests.

export const VP_MIN = 60 * 1000;
export const VP_HOUR = 60 * VP_MIN;
export const VP_DAY = 24 * VP_HOUR;

// The integrations whose devices are VPN peers, and the network each one belongs to.
export const VP_NETWORKS = {
  tailscale: "tailscale",
  tailscale_helper: "tailscale",
  netbird: "netbird",
  wg_easy: "wireguard",
  wgdashboard: "wireguard",
  wgdashboard_monitor: "wireguard",
  headscale_monitor: "headscale",
};
export const VP_NAMES = { tailscale: "Tailscale", wireguard: "WireGuard", netbird: "NetBird", headscale: "Headscale" };

const vpPlain = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_\-.·]+/g, " ")
    .toLowerCase()
    .trim();

export const vpGone = (st) => !st || ["unavailable", "unknown", ""].includes(st.state);

// A point in time: a timestamp sensor's state, or seconds since 1970 (WireGuard's own handshake). 0 is "never".
export const vpTime = (v) => {
  if (v == null || v === "" || v === "unknown" || v === "unavailable") return null;
  const n = Number(v);
  if (Number.isFinite(n)) return n > 1e12 ? n : n > 1e9 ? n * 1000 : null;
  const t = new Date(v).getTime();
  return Number.isFinite(t) && t > 0 ? t : null;
};

const VP_UNITS = { b: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4 };
// Bytes (or bytes per second) from a data size or a data rate, whatever its unit (bits too).
export const vpBytes = (value, unit) => {
  const v = Number(value);
  if (value == null || value === "" || !Number.isFinite(v)) return null;
  const u = String(unit || "B").replace("/s", "");
  const bits = /bit/i.test(u);
  const k = VP_UNITS[(bits ? u.replace(/bits?/i, "b") : u).toLowerCase()];
  return k == null ? null : (v * k) / (bits ? 8 : 1);
};

// The role of an entity on a peer's device: up (connected or not), seen (last seen, last handshake), expires, eternal
// (its key does not expire), update, approval, login, rxRate, txRate, rx, tx, routes. `esp`: only its WireGuard entities.
export const vpRole = (hass, id, esp = false) => {
  const st = hass.states[id];
  if (!st) return null;
  const e = hass.entities?.[id] || {};
  const dev = hass.devices?.[e.device_id];
  const device = vpPlain(dev?.name_by_user || dev?.name);
  const strip = (s) => (device && s.startsWith(`${device} `) ? s.slice(device.length + 1) : s);
  const key = vpPlain(e.translation_key);
  const label = `${key} | ${strip(vpPlain(id.slice(id.indexOf(".") + 1)))} | ${strip(vpPlain(st.attributes?.friendly_name))}`;
  const has = (re) => re.test(label);
  if (esp && !has(/wireguard|\bwg\b/)) return null;
  const domain = id.slice(0, id.indexOf("."));
  const cls = st.attributes?.device_class;
  if (domain === "binary_sensor") {
    if (has(/expiry disabled/)) return "eternal";
    if (has(/login expired/)) return "login";
    if (has(/approval/)) return "approval";
    if (e.platform === "wg_easy" && has(/\benabled\b/)) return "enabled";
    if (cls === "update") return "update";
    if (has(/nameserver|zone|service|resource|routing|database|network routed/)) return null;
    if (cls === "connectivity" || has(/\b(connected|online|connection state)\b/)) return "up";
    return null;
  }
  if (domain === "update") return key === "management" ? null : "update";
  if (domain !== "sensor") return null;
  if (cls === "timestamp") return has(/last seen|handshake/) ? "seen" : has(/\bexpir(es|ation)\b/) && !has(/token/) ? "expires" : null;
  const received = has(/\b(rx|received|receive|download)\b/);
  const sent = has(/\b(tx|sent|send|transmitted|upload)\b/);
  if (received !== sent) {
    if (cls === "data_rate") return received ? "rxRate" : "txRate";
    if (cls === "data_size") return received ? "rx" : "tx";
  }
  return has(/approved routes/) ? "routes" : null;
};

// What the peer is, from its system (the device's model) and its name: its icon, its group on the plan, and whether it
// is meant to stay up. A phone or a laptop goes to sleep: it is never "lost".
const VP_KINDS = [
  ["phone", "mdi:cellphone", /\b(ios|android|phone|iphone|pixel|galaxy|mobile|smartphone|telephone|handy)\b/],
  ["phone", "mdi:tablet", /\b(ipad|ipados|tablet|tablette)\b/],
  ["tv", "mdi:television", /\b(tvos|tv|appletv|shield)\b/],
  ["router", "mdi:router-wireless", /\b(router|routeur|gateway|gw|openwrt|opnsense|pfsense|firewall|unifi|edge)\b/],
  ["server", "mdi:nas", /\b(nas|synology|dsm|qnap|truenas|unraid)\b/],
  ["server", "mdi:cloud-outline", /\b(vps|cloud|hetzner|ovh|droplet|ec2|oracle)\b/],
  ["computer", "mdi:laptop", /\b(laptop|macbook|macos|notebook|portable|thinkpad)\b/],
  ["computer", "mdi:desktop-tower-monitor", /\b(windows|desktop|pc|imac|workstation|bureau)\b/],
  ["site", "mdi:home-outline", /\b(home|house|cabin|chalet|cottage|office|workshop|site|maison|parents|barn|garage)\b/],
  ["server", "mdi:server-network", /\b(server|serveur|srv|linux|freebsd|proxmox|pve|node|host|docker|pi|raspberry|raspberrypi|homeassistant)\b/],
];
const VP_AWAKE = new Set(["router", "server", "site"]);
export const vpKind = (name, model) => {
  // The name says more than the system: "nas" under Linux, "office-pc" under Windows.
  const n = vpPlain(name).replace(/(\D)(\d+)\b/g, "$1 $2");
  const hit = VP_KINDS.find((k) => k[2].test(n)) || VP_KINDS.find((k) => k[2].test(vpPlain(model)));
  return hit ? { kind: hit[0], icon: hit[1], awake: VP_AWAKE.has(hit[0]) } : { kind: "other", icon: "mdi:lan-connect", awake: false };
};

// The peers of one device holding several of them, one name per peer ("Alex connected", "Alex last handshake"): what
// the names of a same kind of entity share at their end is not the peer's name.
const vpSplit = (hass, ids) => {
  const text = (id) => {
    const dev = hass.devices?.[hass.entities[id].device_id];
    const s = hass.states[id].attributes?.friendly_name || id;
    const d = dev?.name_by_user || dev?.name;
    return d && s.startsWith(`${d} `) ? s.slice(d.length + 1) : s;
  };
  const kinds = {};
  for (const id of ids) if (hass.entities[id].translation_key !== "connected_peers") (kinds[hass.entities[id].translation_key] ||= []).push([id, text(id).split(" ")]);
  const out = new Map();
  for (const list of Object.values(kinds)) {
    let n = 0;
    while (list.length > 1 && list.every(([, w]) => w.length > n + 1 && w.at(-1 - n) === list[0][1].at(-1 - n))) n++;
    for (const [id, words] of list) {
      const name = n ? words.slice(0, -n).join(" ") : words.join(" ").replace(/ (connected|last handshake|data received|data sent)$/i, "");
      if (!out.has(name)) out.set(name, []);
      out.get(name).push(id);
    }
  }
  return out;
};

// The peers written by the WireGuard app's status page into one sensor's attributes: { <peer>: { latest_handshake,
// transfer_rx, transfer_tx } }.
const vpAttributePeers = (st) => Object.entries(st?.attributes || {}).filter(([, v]) => v && typeof v === "object" && !Array.isArray(v) && "latest_handshake" in v);

// Every peer: { id, name, net, model, url, roles… } — the entity of each role. `peers` (YAML) adds to a found peer or
// makes a new one; `networks` and `exclude` leave some out.
export const vpDiscover = (hass, config) => {
  const byDevice = new Map();
  const split = new Map();
  const out = [];
  for (const [id, e] of Object.entries(hass.entities || {})) {
    if (!hass.states[id] || e.hidden || !e.device_id) continue;
    if (e.platform === "wgdashboard_monitor") {
      if (!split.has(e.device_id)) split.set(e.device_id, []);
      split.get(e.device_id).push(id);
      continue;
    }
    const net = VP_NETWORKS[e.platform] || (e.platform === "esphome" ? "wireguard" : null);
    const role = net && vpRole(hass, id, e.platform === "esphome");
    if (!role) continue;
    if (!byDevice.has(e.device_id)) byDevice.set(e.device_id, { id: e.device_id, net });
    byDevice.get(e.device_id)[role] ||= id;
  }
  for (const p of byDevice.values()) {
    // A server or a network has no status of its own: not a peer.
    if (!p.up && !p.seen) continue;
    const dev = hass.devices?.[p.id] || {};
    out.push({ ...p, name: dev.name_by_user || dev.name || p.up || p.seen, model: dev.model || "", url: dev.configuration_url });
  }
  for (const [device, ids] of split)
    for (const [name, list] of vpSplit(hass, ids)) {
      const p = { id: `${device}/${name}`, net: "wireguard", name, model: "" };
      for (const id of list) p[{ connected: "up", last_handshake: "seen", data_received: "rx", data_sent: "tx" }[hass.entities[id].translation_key]] ||= id;
      if (p.up || p.seen) out.push(p);
    }
  for (const [id, st] of Object.entries(hass.states)) if (id.startsWith("sensor.") && !hass.entities?.[id]?.hidden) for (const [key, v] of vpAttributePeers(st)) out.push({ id: `${id}/${key}`, net: "wireguard", name: v.name || key, model: "", attr: [id, key] });

  for (const x of Array.isArray(config.peers) ? config.peers : []) {
    if (!x || typeof x !== "object") continue;
    const same = (p) => (x.device && p.id === x.device) || (x.entity && [p.up, p.seen, p.attr?.[0]].includes(x.entity) && (!p.attr || p.name === x.peer)) || (!x.entity && !x.device && x.peer && p.name === x.peer);
    let p = out.find(same);
    if (!p && x.entity) {
      const dev = hass.devices?.[hass.entities?.[x.entity]?.device_id];
      const seen = hass.states[x.entity]?.attributes?.device_class === "timestamp";
      p = { id: x.entity, net: "other", name: hass.states[x.entity]?.attributes?.friendly_name || x.entity, model: dev?.model || "", [seen ? "seen" : "up"]: x.entity };
      out.push(p);
    }
    if (!p) continue;
    const { name, icon, network, watch, exit_node, hide, handshake, received, sent } = x;
    Object.assign(p, name && { name }, icon && { icon }, network && { net: Object.keys(VP_NAMES).find((k) => k === vpPlain(network)) || network }, watch != null && { watch }, exit_node != null && { exit: exit_node }, hide && { hide });
    if (handshake) p.seen = handshake;
    for (const [id, a, b] of [[received, "rx", "rxRate"], [sent, "tx", "txRate"]]) if (id) p[hass.states[id]?.attributes?.device_class === "data_rate" ? b : a] = id;
  }
  const nets = [].concat(config.networks || []).map((n) => vpPlain(n));
  const drop = new Set([].concat(config.exclude || []));
  return out
    .filter((p) => !p.hide && !drop.has(p.id) && !drop.has(p.name) && (!nets.length || nets.includes(vpPlain(p.net))))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
};

// ── Last 24 hours ────────────────────────────────────────────────────────────
// A status' history: [[time, up]…], `up` true, false or null (unknown), each holding until the next.
export const vpStatusRows = (rows) => rows.map(([t, s]) => [t, ["on", "home", "connected", "online"].includes(s) ? true : ["off", "not_home", "disconnected", "offline"].includes(s) ? false : null]);

// The same from the "last seen" times alone: up from each one, for `timeout` after it.
export const vpSeenRows = (rows, timeout) => {
  const seen = [...new Set(rows.map(([, s]) => vpTime(s)).filter((t) => t != null))].sort((a, b) => a - b);
  const out = [];
  let end = null;
  for (const t of seen) {
    if (end == null || t > end) {
      if (end != null) out.push([end, false]);
      out.push([t, true]);
    }
    end = Math.max(end ?? 0, t + timeout);
  }
  if (end != null) out.push([end, false]);
  return out;
};

// The day in `n` slots: "up", "down" (at least `grace` of the slot, or half of it) or "none" (not known), with the share of
// the time up and the number of drops of at least `grace`. Null without any known time.
export const vpDay = (rows, now, { n = 48, grace = 5 * VP_MIN } = {}) => {
  const from = now - VP_DAY;
  const spans = rows.map(([t, up], i) => [Math.max(from, t), Math.min(now, rows[i + 1]?.[0] ?? now), up]).filter(([a, b, up]) => b > a && up != null);
  // Two spans in a row with the same state are one drop, not two.
  const joined = [];
  for (const s of spans) {
    const prev = joined.at(-1);
    if (prev && prev[2] === s[2] && prev[1] === s[0]) prev[1] = s[1];
    else joined.push([...s]);
  }
  const known = joined.reduce((a, s) => a + s[1] - s[0], 0);
  if (!known) return null;
  const down = joined.filter((s) => !s[2] && s[1] - s[0] >= grace);
  const lost = down.reduce((a, s) => a + s[1] - s[0], 0);
  const slot = VP_DAY / n;
  const over = (list, a, b) => list.reduce((x, s) => x + Math.max(0, Math.min(b, s[1]) - Math.max(a, s[0])), 0);
  const slots = Array.from({ length: n }, (_, i) => {
    const [a, b] = [from + i * slot, from + (i + 1) * slot];
    if (!over(joined, a, b)) return "none";
    return over(down, a, b) >= Math.min(grace, slot / 2) ? "down" : "up";
  });
  return { slots, known, share: 1 - lost / known, drops: down.length, since: down.at(-1)?.[1] >= now ? down.at(-1)[0] : null };
};

// ── Traffic ──────────────────────────────────────────────────────────────────
// Bytes per second from a counter's readings [[time, bytes]…] over the last ten minutes; a counter that goes back
// (a restart) starts again. Null without two readings.
export const vpRate = (rows, now) => {
  const list = rows.filter((r) => r[1] != null);
  const first = list.findLastIndex((r) => r[0] <= now - 10 * VP_MIN);
  const used = list.slice(Math.max(0, first));
  if (used.length < 2) return null;
  let sum = 0;
  for (let i = 1; i < used.length; i++) sum += Math.max(0, used[i][1] - used[i - 1][1]);
  const span = now - Math.max(used[0][0], now - 10 * VP_MIN);
  return span > 5000 ? (sum * 1000) / span : null;
};

// ── Plan ─────────────────────────────────────────────────────────────────────
// The tunnel's width, from its traffic: 3 px at rest, one step per tenfold from 10 kB/s, 11 px at most.
export const vpWidth = (rate) => (rate > 1e4 ? Math.min(11, 3 + 2.6 * Math.log10(rate / 1e4)) : 3);

const VP_ORDER = { exit: 0, server: 1, computer: 2, phone: 3, tv: 4, router: 5, site: 6, other: 7 };
// The nodes at the end of the tunnels, `max` at most: every peer on its own, or the calm ones of a same kind together,
// the most numerous first. Exit nodes, lost peers and those with traffic stay on their own as long as they can. The lost
// ones are last, nearest the alerts.
export const vpNodes = (peers, max) => {
  const node = (p) => ({ peers: [p], kind: p.kind, net: p.net, rank: p.exit ? VP_ORDER.exit : VP_ORDER[p.kind] });
  const lost = peers.filter((p) => p.state === "lost").map(node);
  const busy = (n) => n.peers[0].exit || n.peers[0].rate > 1e4;
  let calm = peers.filter((p) => p.state !== "lost").map(node);
  const merge = (pick, kind) => {
    const list = calm.filter(pick);
    if (list.length < 2) return;
    calm = calm.filter((n) => !pick(n));
    const all = list.flatMap((n) => n.peers);
    calm.push({ peers: all, kind, net: all.every((p) => p.net === all[0].net) ? all[0].net : null, rank: VP_ORDER[kind] ?? 8 });
  };
  const room = Math.max(1, max - lost.length);
  const count = (k) => calm.filter((n) => n.kind === k && !busy(n)).length;
  for (const k of Object.keys(VP_ORDER).sort((a, b) => count(b) - count(a))) if (calm.length > room) merge((n) => n.kind === k && !busy(n), k);
  if (calm.length > room) merge((n) => n.peers.length === 1 && !busy(n), "other");
  if (calm.length > room) {
    // Still too many: only the busiest stay on their own.
    const keep = new Set([...calm].sort((a, b) => busy(b) - busy(a) || (b.peers[0].rate || 0) - (a.peers[0].rate || 0)).slice(0, room - 1));
    merge((n) => !keep.has(n), "other");
  }
  if (lost.length > max - calm.length && lost.length > 1) {
    const few = lost.slice(0, Math.max(0, max - calm.length - 1));
    const rest = lost.slice(few.length).flatMap((n) => n.peers);
    lost.splice(0, lost.length, ...few, { peers: rest, kind: "other", net: null, rank: 9 });
  }
  return [...calm.sort((a, b) => a.rank - b.rank), ...lost];
};

// The Intl formats, made once per language and options (a render formats many numbers).
export const vpIntlCache = new Map();
export const vpIntl = (Kind, lang, opts) => {
  const key = `${Kind.name}|${lang}|${JSON.stringify(opts)}`;
  if (!vpIntlCache.has(key)) vpIntlCache.set(key, new Kind(lang, opts));
  return vpIntlCache.get(key);
};
