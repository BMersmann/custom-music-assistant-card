# Custom Music Assistant Card for Home Assistant

A custom Lovelace card for Music Assistant with:
- **Player Controls**: Play/Pause, Next/Previous, Volume, Shuffle, Repeat
- **Album Art Display**: Dynamic cover art from your Music library
- **Content Browser**: Browse pre-loaded playlists, podcasts, and audiobooks (Hörbücher)
- **Multi-Player Support**: Select any MusicAssistant player
- **Now Playing Info**: Track title, artist, album, progress bar

## Features

### 🔀 Player Controls
- Play, Pause, Next, Previous
- Volume slider with mute toggle
- Shuffle and Repeat modes

### 📚 Content Browser
Pre-loaded content categories:
- **Playlists** – Your favorite curated playlists
- **Podcasts** – Podcast subscriptions
- **Hörbücher (Audiobooks)** – Audiobook collection

Content can be pre-filled via YAML config or dynamically loaded from your MusicAssistant library.

## Installation

### Manual Installation
1. Copy `dist/custom-ma-card.js` to `/config/www/community/custom-ma-card/` on your HA instance
2. Add resource in Lovelace dashboard configuration
3. Use the card in your dashboard YAML

### Via HACS (when published)
1. Add custom repository in HACS
2. Install "Custom Music Assistant Card"
3. Restart HA or clear browser cache

## Configuration

```yaml
type: custom:music-assistant-card
title: "🎵 Meine Musik"
player_entity: media_player.respeaker_lite
# or auto-detect active player:
auto_detect_player: true

# Content browser - pre-loaded or dynamic
content:
  mode: dynamic  # "dynamic" loads from MA library, "static" uses preloaded.yaml
  # For static mode:
  # mode: static
  # config_path: /config/www/community/custom-ma-card/config/preloaded.yaml

# Display options
show_album_art: true
show_now_playing: true
show_progress: true
show_volume: true

# Layout
layout: vertical  # "vertical" or "horizontal"
theme: auto       # "auto", "dark", "light"
```

## Pre-loaded Content

Edit `config/preloaded.yaml` to define your own playlists, podcasts, and audiobooks:

```yaml
playlists:
  - name: "Morgen Routine"
    uri: "music_assistant://playlist/abc123"
    image: "/local/images/morning.jpg"
  - name: "Arbeits-Fokus"
    uri: "music_assistant://playlist/def456"

podcasts:
  - name: "NDR Kultur"
    uri: "music_assistant://podcast/xyz789"
    image: "/local/images/ndr.jpg"

audiobooks:
  - name: "Der Herr der Ringe"
    uri: "music_assistant://audiobook/hoerbuch001"
    image: "/local/images/lotr.jpg"
```

## Development

```bash
npm install
npm run build
```

## License

MIT
