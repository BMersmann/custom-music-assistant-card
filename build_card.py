CARD_HEADER = r"""/**
 * Custom Music Assistant Card for Home Assistant
 * Player controls + Content browser (Playlists, Podcasts, Hörbücher)
 * @custom-elem music-assistant-card
 */
(function () {
  "use strict";

  var DEFAULT_PRELOADED = {
    playlists: [
      { name: "Morgen Routine", uri: "music_assistant://playlist/morning", icon: "mdi:sun-variant", description: "Energetisch starten" },
      { name: "Abend Relax", uri: "music_assistant://playlist/evening", icon: "mdi:moon-waning-crescent", description: "Runterkommen" },
      { name: "Workout Power", uri: "music_assistant://playlist/workout", icon: "mdi:dumbbell", description: "High-Energy" },
      { name: "Konzentration", uri: "music_assistant://playlist/focus", icon: "mdi:brain", description: "Fokus-Musik" },
    ],
    podcasts: [
      { name: "Fest & Flauschig", uri: "music_assistant://podcast/fefla", icon: "mdi:microphone", description: "Comedy-Podcast" },
      { name: "Gemischtes Hack", uri: "music_assistant://podcast/ghack", icon: "mdi:microphone", description: "Comedy-Podcast" },
      { name: "NDR Kultur", uri: "music_assistant://podcast/ndr", icon: "mdi:book-open-page-variant", description: "Kultur" },
    ],
    audiobooks: [
      { name: "Der Herr der Ringe", uri: "music_assistant://audiobook/lotr", icon: "mdi:book", description: "J.R.R. Tolkien" },
      { name: "Harry Potter", uri: "music_assistant://audiobook/hp1", icon: "mdi:book", description: "J.K. Rowling" },
      { name: "Sherlock Holmes", uri: "music_assistant://audiobook/sherlock", icon: "mdi:book", description: "A. Conan Doyle" },
    ],
  };

  function formatDuration(sec) {
    if (!sec || isNaN(sec)) return "0:00";
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ":" + s.toString().padStart(2, "0");
  }
  function parseMAUri(uri) {
    if (!uri) return { type: null, id: null };
    var m = uri.match(/music_assistant:\\/\\/([^\\/]+)\\/([^\\/]+)/);
    return m ? { type: m[1], id: m[2] } : { type: null, id: uri };
  }

  var CARD_CSS = document.createElement("style");
  CARD_CSS.textContent = `
    .ma-card { display:flex;flex-direction:column;gap:12px; }
    .ma-header { display:flex;align-items:center;justify-content:space-between;margin-bottom:4px; }
    .ma-title { font-size:18px;font-weight:600;margin:0; }
    .ma-player-sel { font-size:13px;padding:4px 8px;border-radius:4px;
      border:1px solid var(--divider-color,#e0e0e0);
      background:var(--primary-background-color);color:var(--primary-text-color);cursor:pointer; }
    .ma-body { display:flex;gap:16px; }
    .ma-art { width:180px;height:180px;border-radius:8px;overflow:hidden;flex-shrink:0;
      background:var(--primary-background-color,#101010);position:relative; }
    .ma-art img { width:100%;height:100%;object-fit:cover; }
    .ma-art.playing img { animation:ma-pulse 2s infinite; }
    @keyframes ma-pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.03)} }
    .ma-art-placeholder { width:100%;height:100%;display:flex;align-items:center;justify-content:center;
      font-size:48px;color:var(--secondary-text-color); }
    .ma-info { flex:1;display:flex;flex-direction:column;gap:4px;min-width:0; }
    .ma-track { font-size:17px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
    .ma-artist { font-size:14px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
    .ma-album { font-size:12px;color:var(--secondary-text-color);opacity:0.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
    .ma-progress { display:flex;align-items:center;gap:8px;font-size:11px;color:var(--secondary-text-color);margin-top:4px; }
    .ma-progress-bar { flex:1;height:4px;background:var(--slider-track-color,#44739e);border-radius:2px;overflow:hidden;cursor:pointer; }
    .ma-progress-fill { height:100%;background:var(--accent-color,#03a9f4);border-radius:2px;transition:width 0.15s linear; }
    .ma-controls { display:flex;align-items:center;justify-content:center;gap:8px;margin-top:4px; }
    .ma-btn { background:none;border:none;color:var(--primary-text-color);cursor:pointer;padding:8px;border-radius:50%;
      display:flex;align-items:center;justify-content:center;transition:all 0.15s; }
    .ma-btn:hover { background:rgba(255,255,255,0.1); }
    .ma-btn.active { color:var(--accent-color,#03a9f4); }
    .ma-btn ha-icon { width:28px;height:28px; }
    .ma-btn.play-pause ha-icon { width:48px;height:48px; }
    .ma-volume { display:flex;align-items:center;gap:8px;margin-top:4px; }
    .ma-vol-slider { flex:1;-webkit-appearance:none;appearance:none;height:4px;
      background:var(--slider-track-color,#44739e);border-radius:2px;outline:none; }
    .ma-vol-slider::-webkit-slider-thumb { -webkit-appearance:none;width:16px;height:16px;border-radius:50%;
      background:var(--accent-color,#03a9f4);cursor:pointer; }
    .ma-tabs { display:flex;gap:4px;border-bottom:1px solid var(--divider-color,#e0e0e0);
      padding-bottom:8px;margin-top:8px; }
    .ma-tab { padding:8px 16px;border:none;background:none;color:var(--secondary-text-color);
      font-size:14px;font-weight:500;cursor:pointer;border-bottom:2px solid transparent;transition:all 0.15s; }
    .ma-tab.active { color:var(--accent-color,#03a9f4);border-bottom-color:var(--accent-color,#03a9f4); }
    .ma-content-list { display:flex;flex-direction:column;gap:4px;max-height:350px;overflow-y:auto;padding:4px 0; }
    .ma-content-item { display:flex;align-items:center;gap:12px;padding:10px;border-radius:8px;
      cursor:pointer;transition:all 0.15s; }
    .ma-content-item:hover { background:rgba(255,255,255,0.08); }
    .ma-content-item.active { background:rgba(3,169,244,0.15); }
    .ma-content-icon { width:48px;height:48px;border-radius:8px;
      background:var(--primary-background-color,#101010);display:flex;align-items:center;justify-content:center;
      flex-shrink:0; }
    .ma-content-icon ha-icon { width:24px;height:24px;color:var(--secondary-text-color); }
    .ma-content-info { flex:1;min-width:0; }
    .ma-content-name { font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
    .ma-content-desc { font-size:12px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
    .ma-play-circle { background:var(--accent-color,#03a9f4);border:none;width:36px;height:36px;
      border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;
      flex-shrink:0;transition:transform 0.15s; }
    .ma-play-circle:hover { transform:scale(1.1); }
    .ma-play-circle ha-icon { width:20px;height:20px;color:white; }
    .ma-empty { text-align:center;padding:24px;color:var(--secondary-text-color); }
    .ma-status { width:8px;height:8px;border-radius:50%;display:inline-block;margin-right:6px; }
    .ma-status.idle { background:var(--secondary-text-color); }
    .ma-status.playing { background:var(--accent-color,#03a9f4);animation:ma-blink 1s infinite; }
    .ma-status.paused { background:#ff9800; }
    @keyframes ma-blink { 0%,100%{opacity:1} 50%{opacity:0.4} }
    .ma-search { display:flex;gap:8px;padding:8px 0; }
    .ma-search input { flex:1;padding:8px 12px;border-radius:8px;
      border:1px solid var(--divider-color,#e0e0e0);
      background:var(--primary-background-color);color:var(--primary-text-color);font-size:14px; }
    .ma-search input:focus { outline:none;border-color:var(--accent-color,#03a9f4); }
  `;
