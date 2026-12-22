// Renders the VPN cards with mock Tailscale, WireGuard and NetBird networks, and saves the README screenshots.
// Usage: npm install && npm run build && node scripts/screenshots/vpn.mjs
// Renders vpn-lost, vpn-all, vpn-day, vpn-networks, vpn-small, vpn-narrow, vpn-mini-lost, vpn-mini-all and
// vpn-mini-zoom, each with its -dark twin (the GIFs: animations.mjs).
import { pair, shoot } from "./harness.mjs";
import { pageScript, setup } from "./mock.mjs";

// Stills: animations: false stills the tunnels, so a capture only changes when the card does.
const still = (file, s) => pair(file, { ...s, config: { animations: false, ...s.config } });
await shoot({
  prefix: "vpn",
  tag: "vpn-card",
  shots: [
    ...still("lost", { scene: "lost" }),
    ...still("all", { scene: "all" }),
    ...still("day", { scene: "lost", config: { history: "open", show_plan: false } }),
    ...still("networks", { scene: "calm", config: { list: "open", show_plan: false } }),
    ...still("small", { scene: "small" }),
    ...still("narrow", { scene: "key", width: 300 }),
  ],
  setup,
  ws: pageScript(),
});
await shoot({
  prefix: "vpn-mini",
  tag: "vpn-mini-card",
  shots: [...still("lost", { scene: "lost" }), ...still("all", { scene: "all" }), ...still("zoom", { scene: "key", open: ".zoom" })],
  setup,
  ws: pageScript(),
});
