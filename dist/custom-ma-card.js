/**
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
  var CARD_CSS = document.createElement("style");
  CARD_CSS.textContent = `
    .ma-card { display:flex;flex-direction:column;gap:12px; }
    .ma-header { display:flex;align-items:center;justify-content:space-between;margin-bottom:4px; }
    .ma-title { font-size:18px;font-weight:600;margin:0; }
    .ma-player-sel { font-size:13px;padding:4px 8px;border-radius:4px;border:1px solid var(--divider-color,#e0e0e0);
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
    .ma-tabs { display:flex;gap:4px;border-bottom:1px solid var(--divider-color,#e0e0e0);padding-bottom:8px;margin-top:8px; }
    .ma-tab { padding:8px 16px;border:none;background:none;color:var(--secondary-text-color);
      font-size:14px;font-weight:500;cursor:pointer;border-bottom:2px solid transparent;transition:all 0.15s; }
    .ma-tab.active { color:var(--accent-color,#03a9f4);border-bottom-color:var(--accent-color,#03a9f4); }
    .ma-content-list { display:flex;flex-direction:column;gap:4px;max-height:350px;overflow-y:auto;padding:4px 0; }
    .ma-content-item { display:flex;align-items:center;gap:12px;padding:10px;border-radius:8px;cursor:pointer;transition:all 0.15s; }
    .ma-content-item:hover { background:rgba(255,255,255,0.08); }
    .ma-content-item.active { background:rgba(3,169,244,0.15); }
    .ma-content-icon { width:48px;height:48px;border-radius:8px;background:var(--primary-background-color,#101010);
      display:flex;align-items:center;justify-content:center;flex-shrink:0; }
    .ma-content-icon ha-icon { width:24px;height:24px;color:var(--secondary-text-color); }
    .ma-content-info { flex:1;min-width:0; }
    .ma-content-name { font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
    .ma-content-desc { font-size:12px;color:var(--secondary-text-color);white-space:nowrap;overflow:hidden;text-overflow:ellipsis; }
    .ma-play-circle { background:var(--accent-color,#03a9f4);border:none;width:36px;height:36px;border-radius:50%;
      display:flex;align-items:center;justify-content:center;cursor:pointer;flex-shrink:0;transition:transform 0.15s; }
    .ma-play-circle:hover { transform:scale(1.1); }
    .ma-play-circle ha-icon { width:20px;height:20px;color:white; }
    .ma-empty { text-align:center;padding:24px;color:var(--secondary-text-color); }
    .ma-status { width:8px;height:8px;border-radius:50%;display:inline-block;margin-right:6px; }
    .ma-status.idle { background:var(--secondary-text-color); }
    .ma-status.playing { background:var(--accent-color,#03a9f4);animation:ma-blink 1s infinite; }
    .ma-status.paused { background:#ff9800; }
    @keyframes ma-blink { 0%,100%{opacity:1} 50%{opacity:0.4} }
    .ma-search { display:flex;gap:8px;padding:8px 0; }
    .ma-search input { flex:1;padding:8px 12px;border-radius:8px;border:1px solid var(--divider-color,#e0e0e0);
      background:var(--primary-background-color);color:var(--primary-text-color);font-size:14px; }
    .ma-search input:focus { outline:none;border-color:var(--accent-color,#03a9f4); }
  `;

  var MA = function(owner) {
    this._hass = null;
    this._playerEntity = null;
    this._players = [];
    this._refreshTimer = null;
    this._activeTab = "playlists";
    this._preloaded = JSON.parse(JSON.stringify(DEFAULT_PRELOADED));
    this._searchQuery = "";
    this._updateInterval = 3000;
    this._el = owner;
  };

  MA.prototype.connectedCallback = function() { this._render(); };

  MA.prototype.setConfig = function(config) {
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
  };

  MA.prototype.setHass = function(hass) {
    this._hass = hass;
    this._collectPlayers();
    this._render();
    this._startRefresh();
  };

  MA.prototype._collectPlayers = function() {
    if (!this._hass) return;
    var self = this;
    this._players = Object.keys(this._hass.states)
      .filter(function(id) { return id.startsWith("media_player."); })
      .map(function(id) {
        var s = self._hass.states[id];
        return { id: id, name: s ? (s.attributes.friendly_name || id.replace("media_player.", "")) : id,
          app_id: s ? s.attributes.app_id : null, device_class: s ? s.attributes.device_class : null };
      });
    var maPlayers = this._players.filter(function(p) { return p.app_id === "music_assistant" || p.device_class === "speaker"; });
    if (maPlayers.length > 0 && !maPlayers.find(function(p) { return p.id === self._playerEntity; })) {
      this._playerEntity = maPlayers[0].id;
    }
  };

  MA.prototype._startRefresh = function() {
    if (this._refreshTimer) clearInterval(this._refreshTimer);
    var self = this;
    this._refreshTimer = setInterval(function() { self._render(); }, this._updateInterval);
  };

  MA.prototype._getState = function() { return this._hass ? this._hass.states[this._playerEntity] : null; };

  MA.prototype._svc = function(domain, service, data) {
    this._hass.callService(domain, service, data).catch(function(err) { console.error("[MA-Card]", err); });
  };

  MA.prototype._togglePlay = function() {
    var st = this._getState();
    if (!st) return;
    this._svc("media_player", st.state === "playing" ? "media_pause" : "media_play", { entity_id: this._playerEntity });
  };

  MA.prototype._next = function() { this._svc("media_player", "media_next_track", { entity_id: this._playerEntity }); };
  MA.prototype._prev = function() { this._svc("media_player", "media_previous_track", { entity_id: this._playerEntity }); };

  MA.prototype._setVol = function(v) { this._svc("media_player", "volume_set", { entity_id: this._playerEntity, volume_level: parseFloat(v) / 100 }); };

  MA.prototype._toggleMute = function() {
    var st = this._getState();
    if (!st) return;
    this._svc("media_player", "volume_mute", { entity_id: this._playerEntity, is_volume_muted: !st.attributes.is_volume_muted });
  };

  MA.prototype._playContent = function(uri) {
    var self = this;
    this._hass.callService("music_assistant", "play_uri", { entity_id: this._playerEntity, uri: uri })
      .catch(function() { self._svc("media_player", "play_media", { entity_id: self._playerEntity, media_content_id: uri, media_content_type: "uri" }); });
  };

  MA.prototype._toggleShuffle = function() {
    var st = this._getState();
    if (!st) return;
    this._svc("media_player", "shuffle_set", { entity_id: this._playerEntity, shuffle: !st.attributes.shuffle });
  };

  MA.prototype._cycleRepeat = function() {
    var st = this._getState();
    if (!st) return;
    var repeats = ["off", "all", "one", "off"];
    var next = repeats[repeats.indexOf(st.attributes.repeat) + 1] || "off";
    this._svc("media_player", "repeat_set", { entity_id: this._playerEntity, repeat: next });
  };

  MA.prototype._switchTab = function(tab) { this._activeTab = tab; this._searchQuery = ""; this._render(); };
  MA.prototype._onSearch = function(e) { this._searchQuery = e.target.value.toLowerCase(); this._render(); };

  MA.prototype._getContent = function() {
    var items = this._preloaded[this._activeTab] || [];
    if (!this._searchQuery) return items;
    var self = this;
    return items.filter(function(i) { return i.name.toLowerCase().includes(self._searchQuery); });
  };

  MA.prototype._getArt = function() {
    var st = this._getState();
    if (!st) return null;
    return st.attributes.entity_picture_local || st.attributes.entity_picture || null;
  };

  MA.prototype._getProgress = function(st) {
    if (!st || !st.attributes.media_duration) return { pct: 0, pos: 0 };
    var now = Date.now();
    var last = new Date(st.last_updated).getTime();
    var pos = (st.attributes.media_position || 0) + (now - last) / 1000;
    return { pct: Math.min(100, (pos / st.attributes.media_duration) * 100), pos: pos };
  };

  MA.prototype._icon = function(mdi) {
    if (window.customElements.get("ha-icon")) {
      var ic = document.createElement("ha-icon");
      ic.setAttribute("icon", mdi);
      return ic;
    }
    var s = document.createElement("span");
    s.textContent = mdi.replace("mdi:", "");
    return s;
  };

  MA.prototype._render = function() {
    if (!this._hass || !this._config) return;
    var self = this;
    var st = this._getState();
    var artUrl = this._getArt();
    var prog = this._getProgress(st);
    var isPlaying = st ? st.state === "playing" : false;
    var volume = st ? Math.round((st.attributes.volume_level || 0.5) * 100) : 50;
    var isMuted = st ? st.attributes.is_volume_muted : false;
    var isShuffle = st ? st.attributes.shuffle : false;
    var repeat = st ? (st.attributes.repeat || "off") : "off";
    var items = this._getContent();
    var card = document.createElement("div");
    card.className = "ma-card";

    // Header
    var header = document.createElement("div");
    header.className = "ma-header";
    var title = document.createElement("h2");
    title.className = "ma-title";
    title.textContent = this._config.title || "\u{1F3B5} Music Assistant";
    header.appendChild(title);
    var sel = document.createElement("select");
    sel.className = "ma-player-sel";
    sel.onchange = function() { self._playerEntity = this.value; self._render(); };
    this._players.forEach(function(p) {
      var o = document.createElement("option");
      o.value = p.id; o.textContent = p.name;
      if (p.id === self._playerEntity) o.selected = true;
      sel.appendChild(o);
    });
    header.appendChild(sel);
    card.appendChild(header);

    // Body: art + info
    var body = document.createElement("div");
    body.className = "ma-body";
    if (this._showAlbumArt) {
      var art = document.createElement("div");
      art.className = "ma-art" + (isPlaying ? " playing" : "");
      if (artUrl) { var img = document.createElement("img"); img.src = artUrl; img.loading = "lazy"; art.appendChild(img); }
      else { var ph = document.createElement("div"); ph.className = "ma-art-placeholder"; ph.appendChild(this._icon("mdi:music-note")); art.appendChild(ph); }
      body.appendChild(art);
    }
    var info = document.createElement("div");
    info.className = "ma-info";
    var tl = document.createElement("div");
    tl.className = "ma-track";
    var dot = document.createElement("span");
    dot.className = "ma-status " + (st ? st.state : "idle");
    tl.appendChild(dot);
    tl.appendChild(document.createTextNode(st ? (st.attributes.media_title || "Nichts wiedergegeben") : "Player nicht verbunden"));
    info.appendChild(tl);
    if (st) {
      var artL = document.createElement("div"); artL.className = "ma-artist"; artL.textContent = st.attributes.media_artist || ""; info.appendChild(artL);
      var alb = document.createElement("div"); alb.className = "ma-album"; alb.textContent = st.attributes.media_album_name || ""; info.appendChild(alb);
    }
    if (this._showProgress && st && st.attributes.media_duration) {
      var pg = document.createElement("div"); pg.className = "ma-progress";
      pg.appendChild(document.createTextNode(formatDuration(prog.pos)));
      var bar = document.createElement("div"); bar.className = "ma-progress-bar";
      var fill = document.createElement("div"); fill.className = "ma-progress-fill"; fill.style.width = prog.pct + "%";
      bar.appendChild(fill); pg.appendChild(bar);
      pg.appendChild(document.createTextNode(" " + formatDuration(st.attributes.media_duration)));
      info.appendChild(pg);
    }
    body.appendChild(info);
    card.appendChild(body);

    // Controls
    var ctrls = document.createElement("div");
    ctrls.className = "ma-controls";
    [{ icon: "mdi:shuffle", cls: "ma-btn" + (isShuffle ? " active" : ""), fn: "_toggleShuffle" },
     { icon: "mdi:skip-previous", cls: "ma-btn", fn: "_prev" },
     { icon: isPlaying ? "mdi:pause" : "mdi:play", cls: "ma-btn play-pause", fn: "_togglePlay" },
     { icon: "mdi:skip-next", cls: "ma-btn", fn: "_next" },
     { icon: repeat === "one" ? "mdi:repeat-once" : "mdi:repeat", cls: "ma-btn" + (repeat !== "off" ? " active" : ""), fn: "_cycleRepeat" }
    ].forEach(function(c) {
      var btn = document.createElement("button");
      btn.className = c.cls;
      btn.appendChild(self._icon(c.icon));
      btn.onclick = function() { self[c.fn](); };
      ctrls.appendChild(btn);
    });
    card.appendChild(ctrls);

    // Volume
    if (this._showVolume) {
      var vol = document.createElement("div"); vol.className = "ma-volume";
      var muteBtn = document.createElement("button"); muteBtn.className = "ma-btn";
      muteBtn.appendChild(self._icon(isMuted ? "mdi:volume-off" : "mdi:volume-high"));
      muteBtn.onclick = function() { self._toggleMute(); };
      vol.appendChild(muteBtn);
      var slider = document.createElement("input");
      slider.type = "range"; slider.className = "ma-vol-slider"; slider.min = "0"; slider.max = "100"; slider.value = volume;
      slider.oninput = function() { self._setVol(this.value); };
      vol.appendChild(slider);
      card.appendChild(vol);
    }

    // Tabs
    var tabsDiv = document.createElement("div"); tabsDiv.className = "ma-tabs";
    [{ id: "playlists", label: "Playlists", icon: "mdi:playlist-music" },
     { id: "podcasts", label: "Podcasts", icon: "mdi:microphone" },
     { id: "audiobooks", label: "H\u00f6rb\u00fccher", icon: "mdi:book" }
    ].forEach(function(t) {
      var tb = document.createElement("button");
      tb.className = "ma-tab" + (t.id === self._activeTab ? " active" : "");
      tb.appendChild(self._icon(t.icon));
      tb.appendChild(document.createTextNode(" " + t.label));
      var tid = t.id; tb.onclick = function() { self._switchTab(tid); };
      tabsDiv.appendChild(tb);
    });
    card.appendChild(tabsDiv);

    // Search
    var searchDiv = document.createElement("div"); searchDiv.className = "ma-search";
    var inp = document.createElement("input"); inp.type = "text"; inp.placeholder = "Suchen..."; inp.value = self._searchQuery;
    inp.oninput = function(e) { self._onSearch(e); };
    searchDiv.appendChild(inp); card.appendChild(searchDiv);

    // Content list
    var listDiv = document.createElement("div"); listDiv.className = "ma-content-list";
    if (items.length === 0) {
      var empty = document.createElement("div"); empty.className = "ma-empty"; empty.textContent = "Keine Inhalte gefunden";
      listDiv.appendChild(empty);
    } else {
      items.forEach(function(item) {
        var it = document.createElement("div"); it.className = "ma-content-item";
        var iconDiv = document.createElement("div"); iconDiv.className = "ma-content-icon";
        iconDiv.appendChild(self._icon(item.icon || "mdi:music-note")); it.appendChild(iconDiv);
        var infoDiv = document.createElement("div"); infoDiv.className = "ma-content-info";
        var nm = document.createElement("div"); nm.className = "ma-content-name"; nm.textContent = item.name; infoDiv.appendChild(nm);
        if (item.description) { var dsc = document.createElement("div"); dsc.className = "ma-content-desc"; dsc.textContent = item.description; infoDiv.appendChild(dsc); }
        it.appendChild(infoDiv);
        var pb = document.createElement("button"); pb.className = "ma-play-circle"; pb.appendChild(self._icon("mdi:play")); it.appendChild(pb);
        var uri = item.uri; it.onclick = function() { self._playContent(uri); };
        listDiv.appendChild(it);
      });
    }
    card.appendChild(listDiv);

    // Update DOM
    this._el.innerHTML = "";
    this._el.appendChild(CARD_CSS);
    this._el.appendChild(card);
  };

  MA.prototype.getCardSize = function() { return 8; };

  // Register
  customElements.get("music-assistant-card") ||
    customElements.define("music-assistant-card", MA);

  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "music-assistant-card",
    name: "Music Assistant Card",
    description: "Player + Playlists, Podcasts, H\u00f6rb\u00fccher",
    domain: "media_player"
  });
})();

