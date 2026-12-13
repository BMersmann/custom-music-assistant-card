/**
 * MusicAssistant API Client
 * Communicates with MusicAssistant via Home Assistant's service calls
 * and the MA REST API (if accessible)
 */

/**
 * Call a Home Assistant service
 * @param {object} hass - Home Assistant object
 * @param {string} service - Service name (e.g., 'play_media')
 * @param {object} data - Service data
 * @param {string} entity_id - Target entity
 */
export async function callMAService(hass, service, data = {}, entity_id) {
  const serviceData = { ...data };
  if (entity_id) {
    serviceData.entity_id = entity_id;
  }
  return hass.callService('music_assistant', service, serviceData);
}

/**
 * Get library items from MusicAssistant
 * @param {object} hass - Home Assistant object
 * @param {string} mediaType - 'playlist', 'podcast', 'audiobook', 'album', 'artist', 'track', 'radio'
 * @param {object} options - Additional options
 */
export async function getLibraryItems(hass, mediaType, options = {}) {
  try {
    const result = await hass.callService('music_assistant', 'get_library', {
      config_entry_id: options.configEntryId || undefined,
      media_type: mediaType,
      favorite: options.favorite !== undefined ? options.favorite : undefined,
      limit: options.limit || 50,
      offset: options.offset || 0,
      username: options.username || undefined,
    });
    return result;
  } catch (error) {
    console.warn(`[MA-API] Failed to get library items for ${mediaType}:`, error);
    return null;
  }
}

/**
 * Search MusicAssistant library
 * @param {object} hass - Home Assistant object
 * @param {string} query - Search query
 * @param {object} options - Search options
 */
export async function searchLibrary(hass, query, options = {}) {
  try {
    const result = await hass.callService('music_assistant', 'search', {
      config_entry_id: options.configEntryId || undefined,
      name: query,
      media_type: options.mediaTypes || undefined,
      artist: options.artist || undefined,
      album: options.album || undefined,
      search_options: {
        limit: options.limit || 25,
        library_only: options.libraryOnly || false,
      },
      username: options.username || undefined,
    });
    return result;
  } catch (error) {
    console.warn(`[MA-API] Search failed:`, error);
    return null;
  }
}

/**
 * Play media by URI
 * @param {object} hass - Home Assistant object
 * @param {string} uri - MusicAssistant URI (e.g., 'music_assistant://playlist/abc123')
 * @param {string} entity_id - Target player entity
 */
export async function playUri(hass, uri, entity_id) {
  return callMAService(hass, 'play_uri', { uri }, entity_id);
}

/**
 * Add items to the queue
 * @param {object} hass - Home Assistant object
 * @param {string} uri - MusicAssistant URI
 * @param {string} entity_id - Target player entity
 */
export async function addToQueue(hass, uri, entity_id) {
  return callMAService(hass, 'add_to_queue', { uri }, entity_id);
}

/**
 * Play media using standard media_player service
 * @param {object} hass - Home Assistant object
 * @param {string} entityId - Media player entity
 * @param {string} mediaId - Media content ID
 * @param {string} mediaType - Media content type
 */
export async function playMedia(hass, entityId, mediaId, mediaType = 'music') {
  return hass.callService('media_player', 'play_media', {
    entity_id: entityId,
    media_content_id: mediaId,
    media_content_type: mediaType,
  });
}

/**
 * Format a duration in seconds to MM:SS
 * @param {number} seconds - Duration in seconds
 */
export function formatDuration(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Get the icon for a media type
 * @param {string} type - Media type
 */
export function getMediaIcon(type) {
  const icons = {
    playlist: 'mdi:playlist-music',
    podcast: 'mdi:microphone',
    audiobook: 'mdi:book-open-page-variant',
    album: 'mdi:album',
    artist: 'mdi:account-music',
    track: 'mdi:music-note',
    radio: 'mdi:radio',
  };
  return icons[type] || 'mdi:music-note';
}

/**
 * Get a display name for a media type in German
 * @param {string} type - Media type
 */
export function getMediaTypeLabel(type) {
  const labels = {
    playlist: 'Playlists',
    podcast: 'Podcasts',
    audiobook: 'Hörbücher',
    album: 'Alben',
    artist: 'Interpreten',
    track: 'Tracks',
    radio: 'Radio',
  };
  return labels[type] || type;
}

/**
 * Extract the MA ID from a URI
 * @param {string} uri - MusicAssistant URI
 */
export function parseMAUri(uri) {
  if (!uri) return { type: null, id: null };
  const match = uri.match(/music_assistant:\/\/(\w+)\/(.+)/);
  if (match) {
    return { type: match[1], id: match[2] };
  }
  return { type: null, id: uri };
}

/**
 * Get album art URL for a media item
 * @param {object} hass - Home Assistant object
 * @param {string} entityId - Media player entity ID
 */
export function getAlbumArtUrl(hass, entityId) {
  const state = hass.states[entityId];
  if (!state) return null;
  // Try entity_picture_local first (proxied through HA)
  if (state.attributes?.entity_picture_local) {
    return `${hass.hassUrl}${state.attributes.entity_picture_local}`;
  }
  // Fall back to entity_picture
  if (state.attributes?.entity_picture) {
    return state.attributes.entity_picture;
  }
  return null;
}

/**
 * Debounce a function call
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in ms
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}
