// The mock VPNs of the screenshots and animations: a Tailscale network, a WireGuard server and a NetBird one, with the
// recorder's last 24 hours of each peer. The clock is fixed, so that a capture only changes when the card does.
const MIN = 60 * 1000;
const HOUR = 60 * MIN;
const NOW = new Date(2026, 5, 20, 16, 12).getTime();
const iso = (t) => new Date(t).toISOString();

// Peers: [name, network, system, { off: hours of the day it was away [[from, to]…] (hours ago), traffic (B/s), … }].
const PEERS = [
  ["nas", "tailscale", "linux", { exit: true, off: [[21.4, 21.1]] }],
  ["laptop", "tailscale", "macOS", { off: [[17.5, 8.5]] }],
  ["office-pc", "tailscale", "windows", { off: [[24, 9]], expires: 6.4 }],
  ["phone-one", "tailscale", "iOS", { off: [[16, 10]] }],
  ["phone-two", "tailscale", "android", {}],
  ["parents-router", "wireguard", "Peer", { off: [[15.6, 15.3]], rx: 1.2e6, tx: 3.1e5, seen: 0.8 }],
  ["vps-paris", "wireguard", "Peer", { rx: 2.4e4, tx: 8.8e4, seen: 1.2 }],
  ["cabin-pi", "wireguard", "Peer", { off: [[2, 0]], lost: true }],
  ["workshop-one", "netbird", "Linux", {}],
  ["workshop-two", "netbird", "Linux", {}],
];

// `scene`: lost (the cabin unreachable, a key to renew), all (every peer online), calm (a laptop asleep), key (a key to
// renew alone), small (one network, no traffic).
const EDIT = {
  lost: (p) => p,
  all: (p) => p.map(([n, net, os, o]) => [n, net, os, { ...o, off: (o.off || []).filter(([, to]) => to), lost: false, expires: null, rx: o.rx ?? (n === "cabin-pi" ? 4.1e4 : undefined), tx: o.tx ?? (n === "cabin-pi" ? 9e3 : undefined), seen: o.seen ?? 1.5 }]),
  calm: (p) => EDIT.all(p).map((x) => (x[0] === "laptop" ? [x[0], x[1], x[2], { off: [[3, 0]] }] : x)),
  key: (p) => EDIT.all(p).map((x) => (x[0] === "office-pc" ? [x[0], x[1], x[2], { ...x[3], expires: 6.4 }] : x)),
  small: (p) => EDIT.all(p).filter((x) => x[1] === "tailscale").slice(0, 4),
};

export const pageScript = () => `(() => {
  const N = ${NOW};
  const R = Date;
  window.Date = class extends R {
    constructor(...a) { super(...(a.length ? a : [N])); }
    static now() { return N; }
  };
  window.__ws = async function (msg) {
    const all = this.__ws?.history ?? {};
    return Object.fromEntries(msg.entity_ids.map((id) => [id, all[id] ?? []]));
  };
})();`;

export const setup = (s) => {
  const states = {};
  const entities = {};
  const devices = {};
  const history = {};
  const add = (id, device, platform, translation_key, state, attributes, changed = NOW - 26 * HOUR) => {
    states[id] = { entity_id: id, state: String(state), attributes, last_changed: iso(changed) };
    entities[id] = { entity_id: id, device_id: device, platform, translation_key };
  };
  for (const [name, net, model, o] of EDIT[s.scene](PEERS)) {
    const slug = name.replaceAll("-", "_");
    const platform = { tailscale: "tailscale", wireguard: "wg_easy", netbird: "netbird" }[net];
    devices[slug] = { id: slug, name, model, ...(net === "tailscale" ? { configuration_url: `https://example.com/machines/${slug}` } : {}) };
    const off = o.off || [];
    const away = off.some(([, to]) => to === 0);
    const up = `binary_sensor.${slug}_${{ tailscale: "connected_to_control", wireguard: "online", netbird: "connected" }[net]}`;
    add(up, slug, platform, { tailscale: "connected_to_control", netbird: "connected" }[net], away ? "off" : "on", { device_class: "connectivity", friendly_name: `${name} connected` }, off.length ? NOW - (away ? off.at(-1)[0] : off.at(-1)[1]) * HOUR : undefined);
    const rows = [[24, off[0]?.[0] === 24 ? "off" : "on"], ...off.flatMap(([a, b]) => [[a, "off"], ...(b ? [[b, "on"]] : [])])];
    history[up] = rows.map(([h, v]) => ({ s: v, lu: (NOW - h * HOUR) / 1000 }));
    if (net === "tailscale") {
      add(`binary_sensor.${slug}_client`, slug, platform, "client", name === "nas" && s.scene === "lost" ? "on" : "off", { device_class: "update", friendly_name: `${name} Client` });
      if (o.expires) add(`sensor.${slug}_expires`, slug, platform, "expires", iso(NOW + o.expires * 24 * HOUR), { device_class: "timestamp", friendly_name: `${name} Expires` });
    }
    if (net !== "wireguard") continue;
    add(`sensor.${slug}_last_handshake`, slug, platform, undefined, iso(NOW - (o.lost ? 2 * HOUR : o.seen * MIN)), { device_class: "timestamp", friendly_name: `${name} last handshake` });
    for (const dir of ["rx", "tx"]) add(`sensor.${slug}_${dir}_rate`, slug, platform, undefined, away ? 0 : (o[dir] ?? 0) / 1000, { device_class: "data_rate", unit_of_measurement: "kB/s", friendly_name: `${name} ${dir} rate` });
  }
  return {
    hass: { language: "en", locale: { language: "en", time_format: "24" }, areas: {}, devices, entities, states, __ws: { history } },
    config: { peers: [{ device: "nas", exit_node: true }], ...s.config },
    open: s.open,
  };
};
