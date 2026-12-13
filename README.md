# Custom Music Assistant Card for Home Assistant

> A custom Lovelace card for Music Assistant with player controls and content browser for playlists, podcasts, and audiobooks (Hörbücher).

[![HA Version](https://img.shields.io/badge/HA-%3E%3D2024.6-blue.svg)](https://www.home-assistant.io/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

## 🎵 Features

- **Player Controls**: Play/Pause, Next/Previous, Shuffle, Repeat
- **Volume Control**: Slider with mute toggle
- **Album Art**: Dynamic cover art with playing animation
- **Progress Bar**: Live track position
- **Content Browser**: Pre-loaded playlists, podcasts, and audiobooks (Hörbücher)
- **Search**: Filter content by name
- **Multi-Player Support**: Select any MusicAssistant player
- **Theme Integration**: Adapts to your Home Assistant theme

## 📦 Installation

### Via HACS (when published)
1. Add custom repository in HACS
2. Install "Custom Music Assistant Card"
3. Restart HA or clear browser cache

### Manual Installation
1. Copy `dist/custom-ma-card.js` to `/config/www/community/custom-ma-card/`
2. Register as a resource in Lovelace dashboard configuration
3. Add the card to your dashboard

## ⚙️ Configuration

```yaml
type: custom:music-assistant-card
title: "🎵 Meine Musik"
player_entity: media_player.respeaker_lite
show_album_art: true
show_progress: true
show_volume: true
```

### Configuration Options

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `title` | string | "🎵 Music Assistant" | Card title |
| `player_entity` | string | "media_player.respeaker_lite" | Target media player |
| `show_album_art` | boolean | true | Show album art |
| `show_progress` | boolean | true | Show progress bar |
| `show_volume` | boolean | true | Show volume control |
| `content` | object | - | Override default content lists |

### Custom Content

```yaml
content:
  playlists:
    - name: "My Playlist"
      uri: "music_assistant://playlist/YOUR_ID"
      icon: "mdi:playlist-music"
      description: "Description"
  podcasts:
    - name: "My Podcast"
      uri: "music_assistant://podcast/YOUR_ID"
      icon: "mdi:microphone"
      description: "Description"
  audiobooks:
    - name: "My Audiobook"
      uri: "music_assistant://audiobook/YOUR_ID"
      icon: "mdi:book"
      description: "Description"
```

## 🎯 Finding MusicAssistant URIs

1. Open Music Assistant app
2. Navigate to the playlist/podcast/audiobook
3. Copy the URI from share button or URL
4. Format: `music_assistant://<type>/<id>`
   - Types: `playlist`, `podcast`, `audiobook`, `album`, `artist`, `track`

## 🛠️ Development

```bash
# Clone the repository
git clone https://github.com/B_Mersmann/custom-music-assistant-card.git

# Build (when build system is set up)
npm install
npm run build
```

## 📝 License

MIT License

## 🙏 Credits

- Built for [Music Assistant](https://music-assistant.io/)
- Home Assistant Lovelace custom card
