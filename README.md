# ha-vpn-card

<!-- ha-marketplace:exclude-start -->
[![Marketplace](https://img.shields.io/badge/Marketplace-Custom-41BDF5.svg)](https://www.home-assistant.io/integrations/marketplace/)
[![HACS Validation](https://github.com/juju35/ha-vpn-card/actions/workflows/hacs.yml/badge.svg)](https://github.com/juju35/ha-vpn-card/actions/workflows/hacs.yml)
[![Validate](https://github.com/juju35/ha-vpn-card/actions/workflows/validate.yml/badge.svg)](https://github.com/juju35/ha-vpn-card/actions/workflows/validate.yml)
[![Lint](https://github.com/juju35/ha-vpn-card/actions/workflows/lint.yml/badge.svg)](https://github.com/juju35/ha-vpn-card/actions/workflows/lint.yml)
[![Release](https://img.shields.io/github/v/release/juju35/ha-vpn-card)](https://github.com/juju35/ha-vpn-card/releases/latest)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://github.com/juju35/ha-vpn-card/blob/main/LICENSE)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/julienstep9)
<!-- ha-marketplace:exclude-end -->

<p align="center"><img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/icon.svg" alt="VPN Card" width="120"></p>

<p align="center">💛 <b>Free and open source.</b> Support my work with a coffee or a <a href="https://github.com/juju35/ha-vpn-card">star on GitHub ⭐</a><br>
<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="36"></a></p>

<p align="center">
  <a href="https://tailscale.com"><img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/tailscale.png" alt="Tailscale" height="48"></a>&nbsp;&nbsp;
  <a href="https://www.wireguard.com"><img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/wg_easy.png" alt="WireGuard" height="48"></a>&nbsp;&nbsp;
  <a href="https://netbird.io"><img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/netbird.png" alt="NetBird" height="48"></a>&nbsp;&nbsp;
  <a href="https://headscale.net"><img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/headscale.png" alt="Headscale" height="48"></a>&nbsp;&nbsp;
  <a href="https://wgdashboard.dev"><img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/wgdashboard.png" alt="WGDashboard" height="48"></a>&nbsp;&nbsp;
  <a href="https://esphome.io"><img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/esphome.png" alt="ESPHome" height="48"></a>
</p>

An illustrated Lovelace card for **your VPNs**: the Tailscale, WireGuard, NetBird and Headscale peers on one plan, the traffic, the remote sites that drop and the keys to renew.

[![Open your Home Assistant instance and open a repository inside the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-vpn-card&category=plugin)

| Card | Type | What it shows |
|---|---|---|
| [VPN](#screenshots) | `custom:vpn-card` | The plan of the tunnels from home, the peers online and the traffic, what to look at (a lost site, a key to renew, an update), the last 24 hours and the networks. |
| [VPN mini](#vpn-mini) | `custom:vpn-mini-card` | The peers online in each network, with a zoom to the full card. |

| A site lost | All online |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-lost.png" alt="A site lost" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-all.png" alt="All online" width="400"> |

## Features

- **Plan of the tunnels**: home at the left, a tunnel to each peer; its width follows its **traffic**, dashes run in it above 10 kB/s, an exit node is violet, a lost peer is dashed in red and cut. Beyond `max_nodes`, the calm peers of a same kind are grouped (*2 phones*); a tap on a group opens the list
- **Lost, or only asleep**: a phone or a laptop goes to sleep, a server, a router or a remote site should not. Only these raise an alert, once away for `grace` minutes; `watch` makes it every peer, or none, and each peer can have its own
- **To look at**: the peers lost, since when, with a *Mute* button until they are back; the **keys that expire** within `expiry_days` days, with a link to the network's console; the logins expired, the peers waiting for approval, the clients to update
- **Traffic**: received and sent, all peers together and one by one, from the integration's rates or from its counters
- **Last 24 hours**, folded by default: a strip of half hours per peer — up, asleep or down —, the availability and the drops of what is watched
- **Networks**, folded by default: every peer by network, with its last handshake
- **Illustrated header**: the home, a remote office and a cabin joined by a tunnel under the ground; its dashes run while a peer is online, the cabin's stretch turns red when one is lost; night with a dark theme
- **Auto-discovery**: no configuration needed with the integrations below; any other `binary_sensor`, `device_tracker` or timestamp can be a peer
- **Mini card**: how many peers are online in each network, the lost one by its name; its zoom button opens the full card in place
- **Tap** a peer to open its entity's details
- Visual editor for both cards, light and dark themes, 22 languages, no external dependency

## Supported integrations

The peers of these integrations are found by themselves:

| | Integration | What the cards show |
|:---:|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/tailscale.png" alt="Tailscale" width="16"> | [Tailscale](https://www.home-assistant.io/integrations/tailscale/) (built in) | Online or not, the last time seen, the key's expiry, the client's updates |
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/tailscale.png" alt="Tailscale" width="16"> | [Tailscale Helper](https://github.com/tobydoescode/hass-integration-tailscale-helper) | Its connection state, on the same devices |
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/netbird.png" alt="NetBird" width="16"> | NetBird, by [jose1711](https://github.com/jose1711/netbird-ha), [Jopo-JP](https://github.com/Jopo-JP/netbird-ha), [rodion981](https://github.com/rodion981/ha-netbird) or [swater2k](https://github.com/swater2k/ha-netbird) | Connected or not, the last time seen, the login expired, the approval waiting |
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/wg_easy.png" alt="WG Easy" width="16"> | [WG Easy](https://github.com/metaathron/ha-wgeasy) | Online or not, the last handshake, the traffic, the peers disabled |
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/wgdashboard.png" alt="WGDashboard" width="16"> | [WGDashboard](https://github.com/the-component-factory/wgdashboard) or [WGDashboard Monitor](https://github.com/Marlboro62/wgdashboard_monitor) | Connected or not, the last handshake, the traffic from the data counters |
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/headscale.png" alt="Headscale" width="16"> | Headscale Monitor, by [Schmitti93](https://github.com/Schmitti93/headscale-ha) or [Tidone](https://github.com/Tidone/homeassistant_headscale) | Online or not, the last time seen, the expiry, the exit nodes (approved routes) |
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/images/esphome.png" alt="ESPHome" width="16"> | [ESPHome](https://www.home-assistant.io/integrations/esphome/) (built in) | The nodes with a [WireGuard](https://esphome.io/components/wireguard/) status or handshake sensor |
| | [RESTful](https://www.home-assistant.io/integrations/rest/) (built in) | The status page of the [WireGuard app](https://github.com/hassio-addons/addon-wireguard), its peers in a sensor's attributes |

Home Assistant has no built-in WireGuard integration for a server: one of those above, or `peers`, brings its peers.

## Prerequisites

- Home Assistant 2024.8 or later
- One of the integrations above, or an entity per peer
- The [recorder](https://www.home-assistant.io/integrations/recorder/) keeping them, for the last 24 hours

<!-- ha-marketplace:exclude-start -->
## Installation

### Via the Marketplace (recommended)

Click the button below to add the repository directly:

[![Add to the Marketplace](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=juju35&repository=ha-vpn-card&category=plugin)

Then click **Install**, and reload your browser when the Marketplace asks you to.

Or manually:

1. Open **Settings → Marketplace → Add from link** (top right; this needs a GitHub account connected)
2. Add `https://github.com/juju35/ha-vpn-card` — Type: **Dashboard**
3. Open **VPN Card** and click **Install**
4. Clear your browser cache and refresh

The Marketplace registers the dashboard resource for you: `/local/community/ha-vpn-card/ha-vpn-card.js`.

### Manual

1. Download `ha-vpn-card.js` and the `ha-vpn-card.i18n.*.js` translation files from the [latest release](https://github.com/juju35/ha-vpn-card/releases/latest)
2. Copy them all to `/config/www/` (without the translation files, the cards show in English)
3. Go to **Settings → Dashboards → Resources** → Add resource:
   - URL: `/local/ha-vpn-card.js`
   - Type: **JavaScript Module**
4. Clear your browser cache and refresh
<!-- ha-marketplace:exclude-end -->

## Configuration

Every option is in the visual editor, except `peers`. In YAML:

```yaml
# Every peer found
type: custom:vpn-card

# Tailscale alone; the NAS is an exit node, the laptop is meant to stay up
type: custom:vpn-card
networks: [tailscale]
peers:
  - device: 0123456789abcdef0123456789abcdef
    exit_node: true
  - peer: laptop
    watch: true

# A peer from any other entity
type: custom:vpn-card
peers:
  - entity: binary_sensor.boat_ping
    name: Boat
    network: ZeroTier
    icon: mdi:sail-boat
    watch: true

# The mini card
type: custom:vpn-mini-card
```

| Option | Type | Default | Description |
|---|---|---|---|
| `networks` | list | every one | Only these: `tailscale`, `wireguard`, `netbird`, `headscale`, or a `network` given in `peers` |
| `exclude` | list | | The devices (or the names) of the peers not to show |
| `peers` | list | | YAML only: options of the peers found, and peers from other entities (see below) |
| `watch` | string | `auto` | Which peers raise an alert: `auto` (servers, routers, remote sites and exit nodes), `all` or `none` |
| `grace` | number | `5` | A peer is lost, and a drop counted, from this long away (min) |
| `timeout` | number | `5` | A peer without a status is online this long after its last handshake (min) |
| `expiry_days` | number | `14` | A key is to renew from this long before its expiry (days) |
| `max_nodes` | number | `7` | The most tunnels on the plan (2 to 20) |
| `history` | string | `folded` | The last 24 hours: `folded`, `open` or `none` |
| `list` | string | `folded` | The networks and their peers: `folded`, `open` or `none` |
| `show_plan` | boolean | `true` | The plan of the tunnels |
| `show_updates` | boolean | `true` | The clients to update |
| `title` | string | `VPN` | Card title |
| `show_title` | boolean | `true` | Show the title |
| `show_subtitle` | boolean | `true` | The line under the title |
| `navigation_path` | string | | A tap on the header opens this dashboard path |
| `illustration` | boolean | `true` | The illustrated header (`false`: the classic header) |
| `illustration_theme` | string | `auto` | `auto` (follows the Home Assistant theme: night with a dark theme, day with a light theme), `day` or `night` |
| `animations` | boolean | `true` | The dashes running in the tunnels. `false` stops everything that moves in this card, its transitions too |
| `zoom` | boolean | `true` | Mini card: the zoom button |
| `language` | string | Home Assistant's | Advanced: one of the [languages](#translations) |

Both cards take every option; the mini card uses the ones of its sections once zoomed in. Only `zoom` is its own.

Each item of `peers` names a peer found, by `device`, `entity` or `peer`, or makes a new one from an `entity`:

| Key | Description |
|---|---|
| `device` | A peer found: its device |
| `peer` | A peer found: its name |
| `entity` | A peer found, by its status; or a new peer: a `binary_sensor`, a `device_tracker`, or a timestamp (its last handshake) |
| `name`, `icon` | Its name and its icon |
| `network` | Its network, for a new peer |
| `watch` | `true`: an alert when it is away; `false`: never |
| `exit_node` | `true`: shown as an exit node (only Headscale tells it by itself) |
| `hide` | `true`: left out |
| `handshake` | Its last handshake (a timestamp) |
| `received`, `sent` | Its traffic: a data rate, or a counter |

### A notification when a site is lost

A card only shows while it is open: for a message on the phone, an automation next to it.

```yaml
automation:
  - alias: Cabin lost
    triggers:
      - trigger: state
        entity_id: binary_sensor.cabin_pi_online
        to: "off"
        for: "00:05:00"
    actions:
      - action: notify.notify
        data:
          message: "The cabin is off the VPN"
```

## Screenshots

| Last 24 hours | Networks |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-day.png" alt="Last 24 hours" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-networks.png" alt="Networks" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-day-dark.png" alt="Last 24 hours, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-networks-dark.png" alt="Networks, dark" width="400"> |

| One network | Narrow, a key to renew |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-small.png" alt="One network" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-narrow.png" alt="Narrow, a key to renew" width="300"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-small-dark.png" alt="One network, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-narrow-dark.png" alt="Narrow, a key to renew, dark" width="300"> |

| A site lost, dark | All online, dark |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-lost-dark.png" alt="A site lost, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-all-dark.png" alt="All online, dark" width="400"> |

### Animations

**Tunnels**: the dashes run from home to each peer with traffic, and in the tunnel of the header. **Lost**: its stretch is red and still. Both still with `animations: false`, or when the system asks for reduced motion.

| Tunnels | Lost |
|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-tunnels.gif" alt="Tunnels" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-lost-tunnel.gif" alt="Lost" width="400"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-tunnels-dark.gif" alt="Tunnels, dark" width="400"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-lost-tunnel-dark.gif" alt="Lost, dark" width="400"> |

### VPN mini

| A site lost | All online | Zoomed in |
|---|---|---|
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-mini-lost.png" alt="A site lost" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-mini-all.png" alt="All online" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-mini-zoom.png" alt="Zoomed in" width="320"> |
| <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-mini-lost-dark.png" alt="A site lost, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-mini-all-dark.png" alt="All online, dark" width="320"> | <img src="https://raw.githubusercontent.com/juju35/ha-vpn-card/main/screenshots/vpn-mini-zoom-dark.png" alt="Zoomed in, dark" width="320"> |

## How it works

- **Peers**: one per device of the integrations above that has a connection status or a last handshake; the role of each entity comes from its translation key, else its id and its name. Hidden entities are left out
- **Online**: from the status; without one, from the last handshake, for `timeout` minutes. WireGuard renews its handshake about every two minutes while there is traffic: a peer without traffic nor `PersistentKeepalive` can look offline while it is reachable
- **Kind**: read in the peer's name (*nas*, *router*, *office-pc*, *cabin*…), else in its system (iOS, Windows, Linux…): it gives its icon, its group on the plan, and whether it is watched. A peer that says nothing of itself is not watched
- **Lost since**: the last handshake or time seen, else the drop in the history, else the status' last change
- **Traffic**: as the integration reports it, so from the server's side for a WireGuard server. A counter gives the average of the last ten minutes; the RESTful sensor's, since the card was opened
- **Last 24 hours**: `history/history_during_period`, fetched at first and every 5 minutes. A drop shorter than `grace` is left out; a time unavailable is not counted, neither up nor down. The total is that of the peers watched
- **Mute**: noted in the browser, so another phone still shows the alert; over once the peer is back
- **Renew**: opens the address the integration gives to the device; the card changes nothing on your VPNs

## Development

```bash
npm install
npm run build        # stamps the version of package.json into dist/ha-vpn-card.js
npm run check        # builds and checks the bundle (run in CI)
npm test             # unit tests
npm run screenshots  # renders the cards with mock networks into screenshots/ (and the GIFs, needs ffmpeg)
```

The source is split into ES modules under `src/shared/` (entry `src/shared/index.js`) and the card in `src/vpn-card.js`; `npm run build` assembles them (`scripts/bundle.mjs`) into the single file the Marketplace serves.

`dist/` is not committed: `npm run build` creates it locally, CI builds it on every push, and the release workflow attaches the built files to the release, which is where the Marketplace installs them from. The screenshots are rendered by the **Screenshots** workflow on each pull request and committed to its branch by the screenshots bot.

### Releasing

1. Bump `version` in `package.json` and run `npm install` so that `package-lock.json` follows
2. Add a `## <version> - <date>` section at the top of [CHANGELOG.md](https://github.com/juju35/ha-vpn-card/blob/main/CHANGELOG.md)
3. Merge to `main`, then run the **Release** workflow by hand (`gh workflow run release.yml`): it builds the card, creates the tag and the GitHub release with the changelog sections as notes, and attaches `ha-vpn-card.js` and its translation files

## Translations

The card's texts follow the language of Home Assistant. Currently supported:

| Language | Code |
|---|---|
| Français | `fr` |
| English | `en` |
| Deutsch | `de` |
| Español | `es` |
| Српски | `sr` |
| Srpski (latinica) | `sr-Latn` |
| Italiano | `it` |
| Nederlands | `nl` |
| Português (Portugal) | `pt` |
| Polski | `pl` |
| Română | `ro` |
| Dansk | `da` |
| Svenska | `sv` |
| Български | `bg` |
| Русский | `ru` |
| Українська | `uk` |
| Magyar | `hu` |
| Slovenčina | `sk` |
| Čeština | `cs` |
| Slovenščina | `sl` |
| Latviešu | `lv` |
| Ελληνικά | `el` |

Contributions for additional languages are welcome!

## License

[MIT](https://github.com/juju35/ha-vpn-card/blob/main/LICENSE)

## Support

If you find this project useful, you can support its development:

<a href="https://buymeacoffee.com/julienstep9"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="50"></a>
