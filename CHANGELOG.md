# Changelog

## 1.0.3 - 2027-01-01

### Fixes
- **`animations: false`** stops everything that moves in the card: its transitions too, and what still moved outside the illustrated header. Its states and its buttons stay.

### Performance
- The JavaScript files of the release are minified: they are about a quarter smaller, so dashboards download and read them faster. Nothing else changes.

## 1.0.2 - 2026-12-27

### Fixes
- With the classic header (`illustration: false`), a page scrolled to its end no longer moves up when the card is drawn again.
- When a value changes, the card is updated in place instead of being written again: hover, focus, scroll and animations are kept.

## 1.0.1 - 2026-12-26

### Fixes
- The dashboard no longer jumps back up when the card is drawn again.

## 1.0.0 - 2026-12-22

### Features
- **VPN Card** (`custom:vpn-card`): the peers of Tailscale, WireGuard, NetBird and Headscale on one card, illustrated. The **plan of the tunnels** from home — each one as wide as its traffic, a lost one dashed and cut —, how many peers are online, and the traffic received and sent.
- **To look at**: a site or a server **lost**, since when, with a *Mute* button; a **key about to expire**, with a link to renew it; an expired login, a peer waiting for approval, the clients to update.
- **Lost or asleep**: a phone or a laptop that goes to sleep is not an alert; a server, a router or a remote site is (`watch` to change it).
- **Last 24 hours**, foldable: a strip of half hours per peer, its availability and its drops.
- **Networks**, foldable: every peer by network, its last handshake and its traffic.
- **Illustrated header**: the home, a remote office and a cabin, joined by a tunnel under the ground, dashes running in it; the cabin's stretch turns red when a peer is lost; night with a dark theme.
- **Auto-discovery** of the peers of the VPN integrations; any other entity by hand (`peers`).
- **VPN Mini Card** (`custom:vpn-mini-card`): the peers online in each network, with a zoom to the full card.
- Visual editor for both cards, light and dark themes, 22 languages.
