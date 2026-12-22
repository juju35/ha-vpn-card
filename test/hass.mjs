// A mock Home Assistant with VPN peers, and callWS answering the recorder's history of each entity.
export const NOW = new Date(2026, 5, 20, 16, 12).getTime();
export const MIN = 60 * 1000;
export const HOUR = 60 * MIN;
export const DAY = 24 * HOUR;
export const iso = (t) => new Date(t).toISOString();
export const st = (entity_id, state, attributes = {}, changed = NOW - DAY) => ({ entity_id, state: String(state), attributes, last_changed: iso(changed) });

export const UP = { device_class: "connectivity" };
export const TS = { device_class: "timestamp" };
export const RATE = { device_class: "data_rate", unit_of_measurement: "kB/s" };
export const SIZE = { device_class: "data_size", unit_of_measurement: "MB" };

// `devices`: { <id>: { name, model, platform, entities: [[id, translation_key, state, attributes, changed]…] } }.
export const makeHass = ({ devices = PEERS, history = {}, extra = {}, ...overrides } = {}) => {
  const states = { ...extra };
  const entities = {};
  for (const [device, d] of Object.entries(devices))
    for (const [id, translation_key, state, attributes = {}, changed] of d.entities) {
      states[id] = st(id, state, { friendly_name: `${d.name} ${translation_key || ""}`.trim(), ...attributes }, changed);
      entities[id] = { entity_id: id, device_id: device, platform: d.platform, translation_key };
    }
  const hass = {
    language: "en",
    locale: { language: "en", time_format: "24" },
    themes: { darkMode: false },
    areas: {},
    devices: Object.fromEntries(Object.entries(devices).map(([id, { entities: _e, platform: _p, ...d }]) => [id, { id, ...d }])),
    entities,
    states,
    calls: [],
    ws: [],
    callService() {},
    ...overrides,
  };
  hass.callWS = async (msg) => {
    hass.ws.push(msg);
    return Object.fromEntries(msg.entity_ids.map((id) => [id, (history[id] || []).map(([t, s]) => ({ s, lu: t / 1000 }))]));
  };
  return hass;
};

export const tail = (id, name, model, on = true, more = [], changed = NOW - DAY) => ({
  name,
  model,
  platform: "tailscale",
  configuration_url: `https://example.com/${id}`,
  entities: [[`binary_sensor.${id}_connected_to_control`, "connected_to_control", on ? "on" : "off", UP, changed], ...more],
});
export const wire = (id, name, minutes, rx = 0, tx = 0) => ({
  name,
  model: "Peer",
  platform: "wg_easy",
  entities: [
    [`binary_sensor.wg_${id}_online`, undefined, minutes < 5 ? "on" : "off", { ...UP, friendly_name: `${name} online` }, NOW - minutes * MIN],
    [`sensor.wg_${id}_last_handshake`, undefined, iso(NOW - minutes * MIN), { ...TS, friendly_name: `${name} last handshake` }],
    [`sensor.wg_${id}_rx_rate`, undefined, rx, { ...RATE, friendly_name: `${name} rx rate` }],
    [`sensor.wg_${id}_tx_rate`, undefined, tx, { ...RATE, friendly_name: `${name} tx rate` }],
  ],
});

export const PEERS = {
  nas: tail("nas", "nas", "linux"),
  laptop: tail("laptop", "laptop", "macOS", false, [], NOW - 3 * HOUR),
  phone: tail("phone", "phone-one", "iOS"),
  router: wire("router", "parents-router", 1, 1200, 310),
  cabin: wire("cabin", "cabin-pi", 120),
};
