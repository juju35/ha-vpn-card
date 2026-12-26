import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { DAY, HOUR, iso, makeHass, MIN, NOW, PEERS, SIZE, st, tail, TS, UP, wire } from "./hass.mjs";
import { fakeNode, load } from "./load.mjs";

const vp = load({ now: NOW });
const { cards } = vp;
const json = (v) => JSON.parse(JSON.stringify(v));
const settle = () => new Promise((r) => setTimeout(r, 0));
beforeEach(() => (vp.window.localStorage.items = {}));

// A card whose shadow root answers every selector with nodes recording their click listeners; its history fetched
// (callWS) before the test reads it.
const make = async (tag, config = {}, hass = makeHass()) => {
  const card = new cards[tag]();
  card.attachShadow();
  const nodes = {};
  // No <ha-card> yet at each draw: the whole card is written, for the tests to read.
  card.shadowRoot.querySelector = (s) => (s === "ha-card" ? null : (nodes[s] ||= fakeNode()));
  card.setConfig({ type: `custom:${tag}`, ...config });
  card.hass = hass;
  await settle();
  await settle();
  return card;
};
const html = (card) => card.shadowRoot.innerHTML;
const names = (list) => json(list.map((p) => p.name));

test("both cards are registered, with their editors and a picker entry", () => {
  for (const tag of ["vpn-card", "vpn-mini-card"]) {
    assert.ok(vp.customElements.get(tag), tag);
    assert.ok(vp.customElements.get(`${tag}-editor`), `${tag}-editor`);
  }
  assert.deepEqual(json(vp.window.customCards.map((c) => c.type)), ["vpn-card", "vpn-mini-card"]);
});

test("discovery: Tailscale — the status, the last seen time, the key, its update; not what the client supports", () => {
  const h = makeHass({
    devices: {
      a: tail("a", "nas", "linux", true, [
        ["binary_sensor.a_client", "client", "on", { device_class: "update" }],
        ["binary_sensor.a_key_expiry_disabled", "key_expiry_disabled", "off"],
        ["binary_sensor.a_supports_udp", "client_supports_udp", "on"],
        ["sensor.a_expires", "expires", iso(NOW + DAY), TS],
        ["sensor.a_last_seen", "last_seen", iso(NOW), TS],
        ["sensor.a_ip", "ip", "100.64.0.1"],
      ]),
    },
  });
  const [p] = json(vp.vpDiscover(h, {}));
  assert.deepEqual(p, { id: "a", net: "tailscale", up: "binary_sensor.a_connected_to_control", update: "binary_sensor.a_client", eternal: "binary_sensor.a_key_expiry_disabled", expires: "sensor.a_expires", seen: "sensor.a_last_seen", name: "nas", model: "linux", url: "https://example.com/a" });
});

test("discovery: WireGuard — status, handshake and rates; the server's own device is not a peer", () => {
  const h = makeHass({
    devices: {
      r: wire("router", "parents-router", 1),
      server: { name: "WireGuard server", model: "Server", platform: "wg_easy", entities: [["sensor.wg_connected", undefined, 2]] },
    },
  });
  const list = json(vp.vpDiscover(h, {}));
  assert.equal(list.length, 1);
  assert.deepEqual([list[0].net, list[0].up, list[0].seen, list[0].rxRate, list[0].txRate], ["wireguard", "binary_sensor.wg_router_online", "sensor.wg_router_last_handshake", "sensor.wg_router_rx_rate", "sensor.wg_router_tx_rate"]);
});

test("discovery: NetBird and Headscale — peers, not networks, nameservers nor totals", () => {
  const h = makeHass({
    devices: {
      p: { name: "workshop", platform: "netbird", entities: [["binary_sensor.w_connected", "connected", "on", UP], ["binary_sensor.w_login", "login_expired", "off"], ["binary_sensor.w_approval", "approval_required", "on"], ["sensor.w_seen", "last_seen", iso(NOW), TS]] },
      n: { name: "Office network", platform: "netbird", entities: [["binary_sensor.n_routing", "routing_peer_online", "on", UP], ["binary_sensor.n_ns", "nameserver", "on", UP], ["sensor.n_peers", "peers_online", 3]] },
      h: { name: "node-one", platform: "headscale_monitor", entities: [["binary_sensor.h_online", "online", "on", UP], ["sensor.h_routes", "approved_routes", "0.0.0.0/0, ::/0"], ["sensor.h_expires", "expiration", iso(NOW + DAY), TS]] },
      s: { name: "Headscale", platform: "headscale_monitor", entities: [["sensor.s_online", "online", 4], ["binary_sensor.s_db", "database_connectivity", "on", UP]] },
    },
  });
  const list = json(vp.vpDiscover(h, {}));
  assert.deepEqual(list.map((p) => [p.name, p.net]), [["node-one", "headscale"], ["workshop", "netbird"]]);
  assert.equal(list[1].approval, "binary_sensor.w_approval");
  assert.equal(list[0].routes, "sensor.h_routes");
});

test("discovery: several peers in one device, whatever the language of their names", () => {
  const e = (id, key, name, state, a = {}) => [id, key, state, { friendly_name: `wg0 ${name}`, ...a }];
  const h = makeHass({
    devices: {
      w: {
        name: "wg0",
        platform: "wgdashboard_monitor",
        entities: [
          e("binary_sensor.a", "connected", "Site nord connecté", "on", UP), e("binary_sensor.b", "connected", "Chalet connecté", "off", UP),
          e("sensor.a", "last_handshake", "Site nord dernière connexion", iso(NOW), TS), e("sensor.b", "last_handshake", "Chalet dernière connexion", iso(NOW - DAY), TS),
          e("sensor.c", "connected_peers", "Pairs connectés", 1),
        ],
      },
    },
  });
  assert.deepEqual(json(vp.vpDiscover(h, {})).map((p) => [p.name, p.up, p.seen]), [["Chalet", "binary_sensor.b", "sensor.b"], ["Site nord", "binary_sensor.a", "sensor.a"]]);
});

test("discovery: the WireGuard app's status page in a sensor's attributes; an ESPHome node's tunnel", async () => {
  const extra = { "sensor.wireguard": st("sensor.wireguard", "OK", { alex: { latest_handshake: (NOW - MIN) / 1000, transfer_rx: 1000, transfer_tx: 5 }, office: { latest_handshake: 0 } }) };
  const devices = { e: { name: "greenhouse", platform: "esphome", entities: [["binary_sensor.greenhouse_wireguard_status", undefined, "on", UP], ["binary_sensor.greenhouse_status", undefined, "on", UP], ["sensor.greenhouse_wireguard_latest_handshake", undefined, iso(NOW), TS]] } };
  const h = makeHass({ devices, extra });
  const list = json(vp.vpDiscover(h, {}));
  assert.deepEqual(list.map((p) => p.name), ["alex", "greenhouse", "office"]);
  assert.equal(list[1].up, "binary_sensor.greenhouse_wireguard_status");
  const card = await make("vpn-card", {}, h);
  assert.deepEqual(json(card._items.peers.map((p) => p.state)), ["up", "up", "lost"], "a handshake that never happened: not connected");
});

test("discovery: networks, exclusions, and the peers of the YAML", () => {
  const h = makeHass({ extra: { "binary_sensor.zt": st("binary_sensor.zt", "on", { ...UP, friendly_name: "Node" }) } });
  assert.deepEqual(names(vp.vpDiscover(h, { networks: ["wireguard"] })), ["cabin-pi", "parents-router"]);
  assert.deepEqual(names(vp.vpDiscover(h, { exclude: ["nas", "cabin"] })), ["laptop", "parents-router", "phone-one"]);
  const list = json(vp.vpDiscover(h, { peers: [{ device: "nas", name: "Storage", exit_node: true, watch: false }, { entity: "binary_sensor.wg_cabin_online", hide: true }, { entity: "binary_sensor.zt", network: "ZeroTier", icon: "mdi:server" }] }));
  assert.deepEqual(list.map((p) => p.name), ["laptop", "Node", "parents-router", "phone-one", "Storage"]);
  assert.deepEqual([list[1].net, list[1].up, list[1].icon], ["ZeroTier", "binary_sensor.zt", "mdi:server"]);
  assert.deepEqual([list[4].exit, list[4].watch], [true, false]);
});

test("the kind of a peer: its name first, then its system; only what stays up is watched", () => {
  for (const [name, model, kind, awake] of [["nas", "linux", "server", true], ["office-pc", "windows", "computer", false], ["alex", "iOS", "phone", false], ["parents-router", "Peer", "router", true], ["cabin-pi", "", "site", true], ["vps1", "", "server", true], ["alex", "", "other", false], ["Téléphone de Sam", "", "phone", false]]) {
    const k = vp.vpKind(name, model);
    assert.deepEqual([k.kind, k.awake], [kind, awake], `${name} ${model}`);
  }
});

test("times and sizes: a date, seconds since 1970, never; decimal, binary and bit units", () => {
  assert.equal(vp.vpTime(iso(NOW)), NOW);
  assert.equal(vp.vpTime(NOW / 1000), NOW);
  assert.equal(vp.vpTime(0), null);
  assert.equal(vp.vpTime("unknown"), null);
  assert.equal(vp.vpBytes("1.5", "MB"), 1.5e6);
  assert.equal(vp.vpBytes("1", "GiB"), 1024 ** 3);
  assert.equal(vp.vpBytes("8", "Mbit/s"), 1e6);
  assert.equal(vp.vpBytes("unknown", "MB"), null);
});

test("the day: slots, availability, drops of at least the grace time, the time it went away", () => {
  const rows = vp.vpStatusRows([[NOW - DAY, "on"], [NOW - 12 * HOUR, "off"], [NOW - 12 * HOUR + 2 * MIN, "on"], [NOW - 2 * HOUR, "off"]]);
  const d = vp.vpDay(rows, NOW);
  assert.equal(d.slots.length, 48);
  assert.deepEqual(json(d.slots.slice(-5)), ["up", "down", "down", "down", "down"]);
  assert.equal(d.drops, 1, "two minutes are not a drop");
  assert.equal(d.since, NOW - 2 * HOUR);
  assert.ok(Math.abs(d.share - 22 / 24) < 1e-9);
  assert.equal(vp.vpDay(vp.vpStatusRows([[NOW - DAY, "unavailable"]]), NOW), null);
  const half = vp.vpDay(vp.vpStatusRows([[NOW - DAY, "unavailable"], [NOW - 12 * HOUR, "on"]]), NOW);
  assert.equal(half.slots[0], "none");
  assert.equal(half.share, 1, "the unknown part is not counted");
});

test("the day from the last seen times alone: away once the timeout is past", () => {
  const seen = [600, 598, 596, 400, 398].map((m) => [NOW - m * MIN, iso(NOW - m * MIN)]);
  const d = vp.vpDay(vp.vpSeenRows(seen, 5 * MIN), NOW);
  assert.equal(d.drops, 2);
  assert.equal(d.since, NOW - 393 * MIN);
});

test("traffic: from a counter over ten minutes, a restart not counted backwards; the tunnel's width", () => {
  const at = (...l) => l.map(([m, v]) => [NOW - m * MIN, v]);
  assert.equal(Math.round(vp.vpRate(at([10, 0], [5, 3e6], [0, 6e6]), NOW)), 10000);
  assert.equal(Math.round(vp.vpRate(at([10, 9e9], [5, 0], [0, 6e6]), NOW)), 10000);
  assert.equal(vp.vpRate(at([5, 10]), NOW), null);
  assert.equal(vp.vpWidth(0), 3);
  assert.equal(vp.vpWidth(1e12), 11);
  assert.ok(vp.vpWidth(1e6) > vp.vpWidth(1e5));
});

test("the plan: one node per peer while they fit, else the calm ones grouped, the lost ones last", () => {
  const p = (name, kind, x = {}) => ({ id: name, name, kind, net: "tailscale", state: "up", rate: 0, ...x });
  const few = [p("a", "phone"), p("b", "server"), p("c", "site", { state: "lost" })];
  assert.deepEqual(json(vp.vpNodes(few, 7).map((n) => n.peers.map((x) => x.name))), [["b"], ["a"], ["c"]]);
  const many = [...Array.from({ length: 12 }, (_, i) => p(`phone${i}`, "phone")), p("nas", "server", { exit: true }), p("vps", "server", { rate: 1e6 }), ...few];
  const nodes = vp.vpNodes(many, 7);
  assert.ok(nodes.length <= 7);
  assert.equal(nodes[0].peers[0].name, "nas");
  assert.equal(nodes.at(-1).peers[0].name, "c");
  assert.equal(nodes.find((n) => n.kind === "phone").peers.length, 13);
  assert.ok(nodes.some((n) => n.peers.length === 1 && n.peers[0].name === "vps"), "traffic stays on its own");
  for (const max of [2, 3, 5]) {
    const all = [...many, ...Array.from({ length: 6 }, (_, i) => p(`l${i}`, "site", { state: "lost" })), ...Array.from({ length: 9 }, (_, i) => p(`x${i}`, "server", { rate: 1e7 }))];
    const out = vp.vpNodes(all, max);
    assert.ok(out.length <= max, `${out.length} of ${max}`);
    assert.equal(out.flatMap((n) => n.peers).length, all.length, "no peer left out");
  }
});

test("full card: the lost site, the plan, the traffic, the laptop asleep", async () => {
  const hass = makeHass();
  const card = await make("vpn-card", {}, hass);
  const h = html(card);
  assert.match(h, /<ha-card class="lvl-lost">/);
  assert.match(h, /class="bpt">1 lost</);
  assert.match(h, /3 of 5 online/);
  assert.match(h, /class="nd t-red bad" data-id="binary_sensor.wg_cabin_online"/);
  assert.match(h, /cabin-pi<\/span><span class="cs">Lost at 14:12 · 2 hours ago/);
  assert.match(h, /laptop<\/span><span class="cs">Asleep/);
  assert.match(h, /Received<\/span><b class="t-green c">1\.2 <small>MB\/s/);
  assert.match(h, /Sent<\/span><b class="t-blue c">310 <small>kB\/s/);
  assert.match(h, /3 tunnels up/);
  assert.match(h, /class="run"/);
  assert.equal(hass.ws[0].type, "history/history_during_period");
  assert.equal(hass.ws.length, 1, "rates need no history");
});

test("muting an alert: the card is calm again, until the peer comes back and is lost anew", async () => {
  const card = await make("vpn-card");
  card._mute("cabin");
  assert.doesNotMatch(html(card), /<ha-card class="lvl-lost/);
  assert.match(html(card), /<span class="mut">Muted/);
  vp.window.localStorage.items["vpn-card:muted"] = JSON.stringify({ cabin: NOW - DAY });
  card._again();
  assert.match(html(card), /<ha-card class="lvl-lost/, "lost after the mute");
});

test("watch: every peer or none; a drop shorter than the grace time is not an alert", async () => {
  assert.match(html(await make("vpn-card", { watch: "all" })), /2 lost/);
  assert.match(html(await make("vpn-card", { watch: "none" })), /<ha-card class="lvl-ok/);
  assert.match(html(await make("vpn-card", { grace: 180 })), /<ha-card class="lvl-ok/);
});

test("keys: about to expire, expired, not when the expiry is disabled; login and approval; the console's link", async () => {
  const key = (days, eternal = "off") => [["sensor.a_expires", "expires", iso(NOW + days * DAY), TS], ["binary_sensor.a_eternal", "key_expiry_disabled", eternal]];
  const one = (more) => make("vpn-card", {}, makeHass({ devices: { a: tail("a", "nas", "linux", true, more) } }));
  const soon = html(await one(key(6.4)));
  assert.match(soon, /<ha-card class="lvl-attention/);
  assert.match(soon, /Key expires in 6 days/);
  assert.match(soon, /href="https:\/\/example.com\/a" target="_blank" rel="noopener noreferrer"/);
  assert.match(html(await one(key(-2.5))), /Key expired 2 days ago/);
  assert.match(html(await one(key(40))), /<ha-card class="lvl-all/);
  assert.match(html(await one(key(6, "on"))), /<ha-card class="lvl-all/);
  assert.match(html(await one([["binary_sensor.a_approval", "approval_required", "on"]])), /Waiting for approval/);
  const h = makeHass({ devices: { a: { ...tail("a", "nas", "linux", true, key(3)), configuration_url: "javascript:alert(1)" } } });
  assert.doesNotMatch(html(await make("vpn-card", {}, h)), /href=/);
});

test("updates: one line for all the clients, hidden by `show_updates: false`", async () => {
  const up = (id) => [[`binary_sensor.${id}_client`, "client", "on", { device_class: "update" }]];
  const h = makeHass({ devices: { a: tail("a", "nas", "linux", true, up("a")), b: tail("b", "vps", "linux", true, up("b")) } });
  assert.match(html(await make("vpn-card", {}, h)), /2 clients to update<\/span><span class="cs">nas, vps/);
  assert.doesNotMatch(html(await make("vpn-card", { show_updates: false }, h)), /to update/);
});

test("the last 24 hours: strips, availability and drops of what is watched; phones only asleep", async () => {
  const history = {
    "binary_sensor.wg_cabin_online": [[NOW - DAY, "on"], [NOW - 2 * HOUR, "off"]],
    "binary_sensor.laptop_connected_to_control": [[NOW - DAY, "on"], [NOW - 3 * HOUR, "off"]],
    "binary_sensor.nas_connected_to_control": [[NOW - DAY, "on"]],
  };
  const card = await make("vpn-card", { history: "open" }, makeHass({ history }));
  const h = html(card);
  assert.match(h, /95\.8 % up · 1 drop/);
  assert.match(h, /class="dr bad"[^>]*><span class="cn">cabin-pi/);
  assert.match(h, />91\.7 %</);
  assert.equal(h.match(/class="strip"/g).length, 5);
  assert.match(h, /class="s-away"/);
  assert.doesNotMatch(html(await make("vpn-card", { history: "none", list: "none" }, makeHass({ history }))), /data-fold=/);
});

test("counters: the traffic from the history and the readings since", async () => {
  const dev = { r: { name: "vps", platform: "wgdashboard", entities: [["binary_sensor.r", "connected", "on", UP], ["sensor.r_rx", "data_received", 106, SIZE], ["sensor.r_tx", "data_sent", 50, SIZE]] } };
  const history = { "sensor.r_rx": [[NOW - 10 * MIN, 100], [NOW - 5 * MIN, 103]], "sensor.r_tx": [[NOW - 10 * MIN, 50]] };
  const hass = makeHass({ devices: dev, history });
  const card = await make("vpn-card", { list: "open" }, hass);
  assert.match(html(card), /↓ 10 kB\/s/);
  assert.match(html(card), /↑ 0 kB\/s/);
  assert.equal(hass.ws.length, 2);
});

test("a group on the plan opens the networks", async () => {
  const devices = Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`p${i}`, tail(`p${i}`, `phone-${i}`, "iOS")]));
  const card = await make("vpn-card", {}, makeHass({ devices }));
  assert.match(html(card), /data-list><ha-icon icon="mdi:cellphone"><\/ha-icon><span class="px"><span class="cn">9 phones/);
  const b = { dataset: {}, addEventListener(_t, fn) { this.fn = fn; } };
  card.shadowRoot.querySelectorAll = (s) => (s === "[data-list]" ? [b] : []);
  card._bindAfter(card.shadowRoot);
  b.fn();
  assert.match(html(card), /class="nh"/);
});

test("offline, and no peer at all", async () => {
  const gone = { a: { ...tail("a", "nas", "linux"), entities: [["binary_sensor.a", "connected_to_control", "unavailable", UP]] } };
  assert.match(html(await make("vpn-card", {}, makeHass({ devices: gone }))), /<ha-card class="lvl-offline/);
  assert.match(html(await make("vpn-card", {}, makeHass({ devices: {} }))), /No VPN peer found/);
});

test("a peer disabled on its server is neither lost nor counted", async () => {
  const w = wire("cabin", "cabin-pi", 120);
  w.entities.push(["binary_sensor.wg_cabin_enabled", undefined, "off", { friendly_name: "cabin-pi enabled" }]);
  const card = await make("vpn-card", { list: "open" }, makeHass({ devices: { nas: PEERS.nas, w } }));
  assert.match(html(card), /<ha-card class="lvl-all/);
  assert.match(html(card), /1 of 1 online/);
  assert.match(html(card), /cabin-pi<\/span><span class="cs">Disabled/);
});

test("the names are escaped", async () => {
  const h = html(await make("vpn-card", { list: "open" }, makeHass({ devices: { a: tail("a", "<img src=x>", "linux") } })));
  assert.doesNotMatch(h, /<img src=x>/);
});

test("mini card: one figure per network, the lost peer by its name, the zoom to the full card", async () => {
  const card = await make("vpn-mini-card");
  assert.match(html(card), /cabin-pi · Lost at 14:12/);
  assert.equal(html(card).match(/class="mk"/g).length, 2);
  assert.match(html(card), /--p:var\(--red\)/);
  card._zoomed = true;
  card._sig = null;
  card._render();
  assert.match(html(card), /class="plan"/);
  const plain = html(await make("vpn-mini-card", { illustration: false }));
  assert.match(plain, /<div class="mini">/);
  assert.doesNotMatch(plain, /class="banner/);
});

test("the dark theme: a night scene; `illustration_theme: day` keeps the day; no animation when asked", async () => {
  const dark = makeHass({ themes: { darkMode: true } });
  assert.match(html(await make("vpn-card", {}, dark)), /class="banner night"/);
  assert.doesNotMatch(html(await make("vpn-card", { illustration_theme: "day" }, dark)), /class="banner night"/);
  assert.match(html(await make("vpn-card")), /<animate/);
  assert.doesNotMatch(html(await make("vpn-card", { animations: false })), /<animate|class="run"/);
});

test("translations: every language has every English key and placeholder", () => {
  const en = vp.VP_I18N.en;
  const holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const [lang, table] of Object.entries(vp.VP_I18N))
    for (const k of Object.keys(en)) {
      assert.ok(table[k], `${lang}.${k}`);
      assert.equal(holes(table[k]), holes(en[k]), `${lang}.${k}`);
    }
  assert.equal(Object.keys(vp.VP_I18N).length, 22);
});

test("plurals, units and times in other languages", async () => {
  const ru = await make("vpn-card", { language: "ru" });
  assert.equal(ru._tn("k_phone", 3, { n: 3 }), "3 телефона");
  assert.equal(ru._tn("k_phone", 5, { n: 5 }), "5 телефонов");
  const fr = await make("vpn-card", { language: "fr" });
  assert.match(fr._rate(1.2e6), /^1,2 Mo\/s$/);
  assert.match(html(fr), /il y a 2 heures/);
});

test("charter: no filled button, tiles with a 10 px radius", async () => {
  const css = html(await make("vpn-card"));
  const rule = (sel) => css.match(new RegExp(`(?:^|[}\\s])${sel.replace(/[.()]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] ?? "";
  assert.match(rule(".btn"), /background: transparent/);
  assert.match(rule(".btn"), /border: 1px solid/);
  assert.match(rule(".ct"), /border-radius: 10px/);
});

test("the editor writes only what differs from the defaults", () => {
  const ed = new (vp.customElements.get("vpn-card-editor"))();
  ed.setConfig({ type: "custom:vpn-card" });
  ed.hass = makeHass();
  const form = ed.children[0];
  const fields = form.schema.flatMap((s) => (s.schema ? s.schema.map((x) => x.name) : [s.name]));
  for (const n of ["networks", "exclude", "watch", "max_nodes", "timeout", "grace", "expiry_days", "history", "list", "language"]) assert.ok(fields.includes(n), n);
  let out;
  ed.dispatchEvent = (e) => (out = e.detail.config);
  form.listeners["value-changed"]({ detail: { value: { type: "custom:vpn-card", grace: 5, history: "folded", watch: "all", networks: [], peers: [{ device: "nas" }] } } });
  assert.deepEqual(json(out), { type: "custom:vpn-card", watch: "all", peers: [{ device: "nas" }] });
});

test("nothing new, no redraw; the state of another entity is not read again", async () => {
  const hass = makeHass();
  const card = await make("vpn-card", {}, hass);
  let models = 0;
  const model = card._model;
  card._model = function (...a) {
    models++;
    return model.apply(this, a);
  };
  for (let i = 0; i < 5; i++) card.hass = { ...hass, states: { ...hass.states } };
  assert.equal(models, 0);
  card.connectedCallback();
  vp.window.tick();
  card.disconnectedCallback();
});

test("a peer written later in a sensor's attributes is found within a minute", async () => {
  let at = NOW;
  const later = load({ now: () => at });
  const hass = (peers) => ({ ...makeHass({ devices: {} }), states: { "sensor.wireguard": st("sensor.wireguard", "OK", peers) } });
  const card = new later.cards["vpn-card"]();
  card.setConfig({ type: "custom:vpn-card" });
  card.hass = hass({});
  assert.equal(card._items.peers.length, 0);
  at += MIN;
  card.hass = hass({ alex: { latest_handshake: at / 1000, transfer_rx: 1, transfer_tx: 1 } });
  assert.deepEqual(json(card._items.peers.map((p) => p.name)), ["alex"]);
});
