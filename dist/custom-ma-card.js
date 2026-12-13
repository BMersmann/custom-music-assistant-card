/**
 * Custom Music Assistant Card for Home Assistant
 * Player controls + Content browser (Playlists, Podcasts, Hörbücher)
 * @custom-elem music-assistant-card
 */
class MusicAssistantCard extends HTMLElement {
  constructor() {
    super();
    this._hass = null;
    this._playerEntity = null;
    this._players = [];
    this._refreshTimer = null;
    this._activeTab = "playlists";
    this._preloaded = JSON.parse(JSON.stringify(DEFAULT_PRELOADED));
    this._searchQuery = "";
    this._updateInterval = 3000;
    this._attached = false;
  }
  setConfig(config) {
    if (!config) throw new Error("No configuration provided");
    this._config = config;
    this._playerEntity = config.player_entity || "media_player.respeaker_lite";
    this._showAlbumArt = config.show_album_art !== false;
    this._showVolume = config.show_volume !== false;
    this._showProgress = config.show_progress !== false;
    if (config.content) {
      if (config.content.playlists) this._preloaded.playlists = config.content.playlists;
      if (config.content.podcasts) this._preloaded.podcasts = config.content.podcasts;
      if (config.content.audiobooks) this._preloaded.audiobooks = config.content.audiobooks;
    }
  }
  set hass(hass) {
    this._hass = hass;
    if (!this._attached) {
      this._attached = true;
      this._collectPlayers();
      this._render();
      this._startRefresh();
    } else {
      this._collectPlayers();
      this._render();
    }
  }
  getCardSize() { return 8; }
  connectedCallback() { this._render(); }
  disconnectedCallback() { if (this._refreshTimer) clearInterval(this._refreshTimer); }
  getStubConfig() { return { player_entity: "media_player.respeaker_lite", show_album_art: true, show_progress: true, show_volume: true }; }
  _collectPlayers() {
    if (!this._hass) return;
    this._players = Object.keys(this._hass.states)
      .filter(id => id.startsWith("media_player."))
      .map(id => {
        const s = this._hass.states[id];
        return { id, name: s ? (s.attributes.friendly_name || id.replace("media_player.", "")) : id, app_id: s ? s.attributes.app_id : null, device_class: s ? s.attributes.device_class : null };
      });
    const maPlayers = this._players.filter(p => p.app_id === "music_assistant" || p.device_class === "speaker");
    if (maPlayers.length > 0 && !maPlayers.find(p => p.id === this._playerEntity)) { this._playerEntity = maPlayers[0].id; }
  }
  _startRefresh() {
    if (this._refreshTimer) clearInterval(this._refreshTimer);
    this._refreshTimer = setInterval(() => this._render(), this._updateInterval);
  }
  _getState() { return this._hass ? this._hass.states[this._playerEntity] : null; }
  _svc(domain, service, data) { this._hass.callService(domain, service, data).catch(err => console.error("[MA-Card]", err)); }
  _togglePlay() {
    const st = this._getState(); if (!st) return;
    this._svc("media_player", st.state === "playing" ? "media_pause" : "media_play", { entity_id: this._playerEntity });
  }
  _next() { this._svc("media_player", "media_next_track", { entity_id: this._playerEntity }); }
  _prev() { this._svc("media_player", "media_previous_track", { entity_id: this._playerEntity }); }
  _setVol(v) { this._svc("media_player", "volume_set", { entity_id: this._playerEntity, volume_level: parseFloat(v) / 100 }); }
  _toggleMute() {
    const st = this._getState(); if (!st) return;
    this._svc("media_player", "volume_mute", { entity_id: this._playerEntity, is_volume_muted: !st.attributes.is_volume_muted });
  }
  _playContent(uri) {
    this._hass.callService("music_assistant", "play_uri", { entity_id: this._playerEntity, uri })
      .catch(() => this._svc("media_player", "play_media", { entity_id: this._playerEntity, media_content_id: uri, media_content_type: "uri" }));
  }
  _toggleShuffle() {
    const st = this._getState(); if (!st) return;
    this._svc("media_player", "shuffle_set", { entity_id: this._playerEntity, shuffle: !st.attributes.shuffle });
  }
  _cycleRepeat() {
    const st = this._getState(); if (!st) return;
    const repeats = ["off", "all", "one", "off"];
    const next = repeats[repeats.indexOf(st.attributes.repeat) + 1] || "off";
    this._svc("media_player", "repeat_set", { entity_id: this._playerEntity, repeat: next });
  }
  _switchTab(tab) { this._activeTab = tab; this._searchQuery = ""; this._render(); }
  _onSearch(e) { this._searchQuery = e.target.value.toLowerCase(); this._render(); }
  _getContent() {
    const items = this._preloaded[this._activeTab] || [];
    if (!this._searchQuery) return items;
    return items.filter(i => i.name.toLowerCase().includes(this._searchQuery));
  }
  _getArt() {
    const st = this._getState(); if (!st) return null;
    return st.attributes.entity_picture_local || st.attributes.entity_picture || null;
  }
  _getProgress(st) {
    if (!st || !st.attributes.media_duration) return { pct: 0, pos: 0 };
    const now = Date.now(); const last = new Date(st.last_updated).getTime();
    const pos = (st.attributes.media_position || 0) + (now - last) / 1000;
    return { pct: Math.min(100, (pos / st.attributes.media_duration) * 100), pos };
  }
  _icon() {
    const s = document.createElement("span"); s.textContent = "♫"; s.className = "ma-music-icon"; return s;
  }
  _render() {
    if (!this._hass || !this._config) return;
    const st = this._getState();
    const artUrl = this._getArt();
    const prog = this._getProgress(st);
    const isPlaying = st ? st.state === "playing" : false;
    const volume = st ? Math.round((st.attributes.volume_level || 0.5) * 100) : 50;
    const isMuted = st ? st.attributes.is_volume_muted : false;
    const isShuffle = st ? st.attributes.shuffle : false;
    const repeat = st ? (st.attributes.repeat || "off") : "off";
    const items = this._getContent();
    this.innerHTML = "";
    const card = document.createElement("div"); card.className = "ma-card";
    // Header
    const header = document.createElement("div"); header.className = "ma-header";
    const title = document.createElement("h2"); title.className = "ma-title"; title.textContent = this._config.title || "Music Assistant";
    header.appendChild(title);
    const sel = document.createElement("select"); sel.className = "ma-player-sel";
    sel.onchange = () => { this._playerEntity = sel.value; this._render(); };
    this._players.forEach(p => {
      const o = document.createElement("option"); o.value = p.id; o.textContent = p.name;
      if (p.id === this._playerEntity) o.selected = true;
      sel.appendChild(o);
    });
    header.appendChild(sel); card.appendChild(header);
    // Body
    const body = document.createElement("div"); body.className = "ma-body";
    if (this._showAlbumArt) {
      const art = document.createElement("div"); art.className = "ma-art" + (isPlaying ? " playing" : "");
      if (artUrl) { const img = document.createElement("img"); img.src = artUrl; img.loading = "lazy"; art.appendChild(img); }
      else { const ph = document.createElement("div"); ph.className = "ma-art-placeholder"; ph.appendChild(this._icon()); art.appendChild(ph); }
      body.appendChild(art);
    }
    const info = document.createElement("div"); info.className = "ma-info";
    const tl = document.createElement("div"); tl.className = "ma-track";
    const dot = document.createElement("span"); dot.className = "ma-status " + (st ? st.state : "idle");
    tl.appendChild(dot); tl.appendChild(document.createTextNode(st ? (st.attributes.media_title || "Nichts wiedergegeben") : "Player nicht verbunden"));
    info.appendChild(tl);
    if (st) {
      const artL = document.createElement("div"); artL.className = "ma-artist"; artL.textContent = st.attributes.media_artist || ""; info.appendChild(artL);
      const alb = document.createElement("div"); alb.className = "ma-album"; alb.textContent = st.attributes.media_album_name || ""; info.appendChild(alb);
    }
    if (this._showProgress && st && st.attributes.media_duration) {
      const pg = document.createElement("div"); pg.className = "ma-progress";
      pg.appendChild(document.createTextNode(formatDuration(prog.pos)));
      const bar = document.createElement("div"); bar.className = "ma-progress-bar";
      const fill = document.createElement("div"); fill.className = "ma-progress-fill"; fill.style.width = prog.pct + "%";
      bar.appendChild(fill); pg.appendChild(bar);
      pg.appendChild(document.createTextNode(" " + formatDuration(st.attributes.media_duration)));
      info.appendChild(pg);
    }
    body.appendChild(info); card.appendChild(body);
    // Controls
    const ctrls = document.createElement("div"); ctrls.className = "ma-controls";
    const controls = [
      { cls: "ma-btn" + (isShuffle ? " active" : ""), fn: "_toggleShuffle" },
      { cls: "ma-btn", fn: "_prev" },
      { cls: "ma-btn play-pause", fn: "_togglePlay" },
      { cls: "ma-btn", fn: "_next" },
      { cls: "ma-btn" + (repeat !== "off" ? " active" : ""), fn: "_cycleRepeat" },
    ];
    controls.forEach(c => {
      const btn = document.createElement("button"); btn.className = c.cls;
      btn.appendChild(this._icon()); btn.onclick = () => this[c.fn]();
      ctrls.appendChild(btn);
    });
    card.appendChild(ctrls);
    // Volume
    if (this._showVolume) {
      const vol = document.createElement("div"); vol.className = "ma-volume";
      const muteBtn = document.createElement("button"); muteBtn.className = "ma-btn";
      muteBtn.appendChild(this._icon()); muteBtn.onclick = () => this._toggleMute();
      vol.appendChild(muteBtn);
      const slider = document.createElement("input"); slider.type = "range"; slider.className = "ma-vol-slider"; slider.min = "0"; slider.max = "100"; slider.value = volume;
      slider.oninput = e => this._setVol(e.target.value);
      vol.appendChild(slider); card.appendChild(vol);
    }
    // Tabs
    const tabsDiv = document.createElement("div"); tabsDiv.className = "ma-tabs";
    const tabs = [
      { id: "playlists", label: "Playlists" },
      { id: "podcasts", label: "Podcasts" },
      { id: "audiobooks", label: "Hörbücher" },
    ];
    tabs.forEach(t => {
      const tb = document.createElement("button"); tb.className = "ma-tab" + (t.id === this._activeTab ? " active" : "");
      tb.appendChild(this._icon()); tb.appendChild(document.createTextNode(" " + t.label));
      tb.onclick = () => this._switchTab(t.id);
      tabsDiv.appendChild(tb);
    });
    card.appendChild(tabsDiv);
    // Search
    const searchDiv = document.createElement("div"); searchDiv.className = "ma-search";
    const inp = document.createElement("input"); inp.type = "text"; inp.placeholder = "Suchen..."; inp.value = this._searchQuery;
    inp.oninput = e => this._onSearch(e);
    searchDiv.appendChild(inp); card.appendChild(searchDiv);
    // Content list
    const listDiv = document.createElement("div"); listDiv.className = "ma-content-list";
    if (items.length === 0) {
      const empty = document.createElement("div"); empty.className = "ma-empty"; empty.textContent = "Keine Inhalte gefunden";
      listDiv.appendChild(empty);
    } else {
      items.forEach(item => {
        const it = document.createElement("div"); it.className = "ma-content-item";
        const iconDiv = document.createElement("div"); iconDiv.className = "ma-content-icon";
        iconDiv.appendChild(this._icon()); it.appendChild(iconDiv);
        const infoDiv = document.createElement("div"); infoDiv.className = "ma-content-info";
        const nm = document.createElement("div"); nm.className = "ma-content-name"; nm.textContent = item.name; infoDiv.appendChild(nm);
        if (item.description) { const dsc = document.createElement("div"); dsc.className = "ma-content-desc"; dsc.textContent = item.description; infoDiv.appendChild(dsc); }
        it.appendChild(infoDiv);
        const pb = document.createElement("button"); pb.className = "ma-play-circle"; pb.appendChild(this._icon()); it.appendChild(pb);
        const uri = item.uri; it.onclick = () => this._playContent(uri);
        listDiv.appendChild(it);
      });
    }
    card.appendChild(listDiv);
    this.appendChild(CARD_CSS); this.appendChild(card);
  }
}

const DEFAULT_PRELOADED = {
  playlists: [
    { name: "Morgen Routine", uri: "music_assistant://playlist/morning", description: "Energetisch starten" },
    { name: "Abend Relax", uri: "music_assistant://playlist/evening", description: "Runterkommen" },
    { name: "Workout Power", uri: "music_assistant://playlist/workout", description: "High-Energy" },
    { name: "Konzentration", uri: "music_assistant://playlist/focus", description: "Fokus-Musik" },
  ],
  podcasts: [
    { name: "Fest \u0026 Flauschig", uri: "music_assistant://podcast/fefla", description: "Comedy-Podcast" },
    { name: "Gemischtes Hack", uri: "music_assistant://podcast/ghack", description: "Comedy-Podcast" },
    { name: "NDR Kultur", uri: "music_assistant://podcast/ndr", description: "Kultur" },
  ],
  audiobooks: [
    { name: "Der Herr der Ringe", uri: "music_assistant://audiobook/lotr", description: "J.R.R. Tolkien" },
    { name: "Harry Potter", uri: "music_assistant://audiobook/hp1", description: "J.K. Rowling" },
    { name: "Sherlock Holmes", uri: "music_assistant://audiobook/sherlock", description: "A. Conan Doyle" },
  ],
};
function formatDuration(sec) {
  if (!sec || isNaN(sec)) return "0:00";
  const m = Math.floor(sec / 60); const s = Math.floor(sec % 60);
  return m + ":" + s.toString().padStart(2, "0");
}
const CARD_CSS = document.createElement("style");
CARD_CSS.textContent = `
  .ma-card { display:flex;flex-direction:column;gap:12px; }
  .ma-header { display:flex;align-items:center;justify-content:space-between;margin-bottom:4px; }
  .ma-title { font-size:18px;font-weight:600;margin:0; }
  .ma-player-sel { font-size:13px;padding:4px 8px;border-radius:4px;border:1px solid var(--divider-color,#e0e0e0); background:var(--primary-background-color);color:var(--primary-text-color);cursor:pointer; }
  .ma-body { display:flex;gap:16px; }
  .ma-art { width:180px;height:180px;border-radius:8px;overflow:hidden;flex-shrink:0; background:var(--primary-background-color,#101010);position:relative; }
  .ma-art img { width:100%;height:100%;object-fit:cover; }
  .ma-art.playing img { animation:ma-pulse 2s infinite; }
  @keyframes ma-pulse { 0%,100%{transform:scale(1)} 50%{transform:scale(1.03)} }
  .ma-art-placeholder { width:100%;height:100%;display:flex;align-items:center;justify-content:center; font-size:48px;color:var(--secondary-text-color); }
  .ma-info { flex:1;display:flex;flex-direction:column;gap:4px;min-width:0; }
  .ma-track { font-size:17px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
  .ma-artist { font-size:14px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
  .ma-album { font-size:12px;color:var(--secondary-text-color);opacity:0.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
  .ma-progress { display:flex;align-items:center;gap:8px;font-size:11px;color:var(--secondary-text-color);margin-top:4px; }
  .ma-progress-bar { flex:1;height:4px;background:var(--slider-track-color,#44739e);border-radius:2px;overflow:hidden;cursor:pointer; }
  .ma-progress-fill { height:100%;background:var(--accent-color,#03a9f4);border-radius:2px;transition:width 0.15s linear; }
  .ma-controls { display:flex;align-items:center;justify-content:center;gap:8px;margin-top:4px; }
  .ma-btn { background:none;border:none;color:var(--primary-text-color);cursor:pointer;padding:8px;border-radius:50%; display:flex;align-items:center;justify-content:center;transition:all 0.15s; }
  .ma-btn:hover { background:rgba(255,255,255,0.1); }
  .ma-btn.active { color:var(--accent-color,#03a9f4); }
  .ma-music-icon { font-size:28px; }
  .ma-btn.play-pause .ma-music-icon { font-size:48px; }
  .ma-volume { display:flex;align-items:center;gap:8px;margin-top:4px; }
  .ma-vol-slider { flex:1;-webkit-appearance:none;appearance:none;height:4px; background:var(--slider-track-color,#44739e);border-radius:2px;outline:none; }
  .ma-vol-slider::-webkit-slider-thumb { -webkit-appearance:none;width:16px;height:16px;border-radius:50%; background:var(--accent-color,#03a9f4);cursor:pointer; }
  .ma-tabs { display:flex;gap:4px;border-bottom:1px solid var(--divider-color,#e0e0e0);padding-bottom:8px;margin-top:8px; }
  .ma-tab { padding:8px 16px;border:none;background:none;color:var(--secondary-text-color); font-size:14px;font-weight:500;cursor:pointer;border-bottom:2px solid transparent;transition:all 0.15s; }
  .ma-tab.active { color:var(--accent-color,#03a9f4);border-bottom-color:var(--accent-color,#03a9f4); }
  .ma-content-list { display:flex;flex-direction:column;gap:4px;max-height:350px;overflow-y:auto;padding:4px 0; }
  .ma-content-item { display:flex;align-items:center;gap:12px;padding:10px;border-radius:8px;cursor:pointer;transition:all 0.15s; }
  .ma-content-item:hover { background:rgba(255,255,255,0.08); }
  .ma-content-item.active { background:rgba(3,169,244,0.15); }
  .ma-content-icon { width:48px;height:48px;border-radius:8px;background:var(--primary-background-color,#101010); display:flex;align-items:center;justify-content:center;flex-shrink:0; }
  .ma-content-icon .ma-music-icon { font-size:24px;color:var(--secondary-text-color); }
  .ma-content-info { flex:1;min-width:0; }
  .ma-content-name { font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
  .ma-content-desc { font-size:12px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
  .ma-play-circle { background:var(--accent-color,#03a9f4);border:none;width:36px;height:36px;border-radius:50%; display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;transition:transform 0.15s; }
  .ma-play-circle:hover { transform:scale(1.1); }
  .ma-play-circle .ma-music-icon { font-size:20px;color:white; }
  .ma-empty { text-align:center;padding:24px;color:var(--secondary-text-color); }
  .ma-status { width:8px;height:8px;border-radius:50%;display:inline-block;margin-right:6px; }
  .ma-status.idle { background:var(--secondary-text-color); }
  .ma-status.playing { background:var(--accent-color,#03a9f4);animation:ma-blink 1s infinite; }
  .ma-status.paused { background:#ff9800; }
  @keyframes ma-blink { 0%,100%{opacity:1} 50%{opacity:0.4} }
  .ma-search { display:flex;gap:8px;padding:8px 0; }
  .ma-search input { flex:1;padding:8px 12px;border-radius:8px;border:1px solid var(--divider-color,#e0e0e0); background:var(--primary-background-color);color:var(--primary-text-color);font-size:14px; }
  .ma-search input:focus { outline:none;border-color:var(--accent-color,#03a9f4); }
`;
if (!customElements.get("music-assistant-card")) {
  customElements.define("music-assistant-card", MusicAssistantCard);
}
window.customCards = window.customCards || [];
window.customCards.push({
  type: "music-assistant-card",
  name: "Music Assistant Card",
  description: "Player + Playlists, Podcasts, Hörbücher",
  domain: "media_player",
});
