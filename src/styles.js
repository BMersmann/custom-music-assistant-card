/**
 * Shared CSS styles for Custom Music Assistant Card
 * Uses Home Assistant's CSS custom properties for theming
 */

export const CARD_STYLES = `
  :host {
    --card-primary-color: var(--primary-text-color, #ffffff);
    --card-secondary-color: var(--secondary-text-color, #b9b9b9);
    --card-accent-color: var(--accent-color, #03a9f4);
    --card-background: var(--card-background-color, var(--card-background, #ffffff));
    --card-border-radius: var(--ha-card-border-radius, 12px);
    --card-padding: var(--ha-card-padding, 16px);
    --ma-player-active: var(--accent-color, #03a9f4);
    --ma-volume-bg: var(--slider-track-color, #44739e);
    --ma-volume-fill: var(--accent-color, #03a9f4);
    --ma-icon-size: 48px;
    --ma-font-size: 14px;
    --ma-font-large: 18px;
    --ma-font-xlarge: 24px;
    --ma-transition: all 0.2s ease-in-out;
    --ma-shadow: var(--ha-card-box-shadow, 0 2px 2px 0 rgba(0,0,0,0.14), 0 3px 1px -2px rgba(0,0,0,0.098), 0 1px 5px 0 rgba(0,0,0,0.084));
  }

  .card-container {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: var(--card-padding);
    border-radius: var(--card-border-radius);
    background: var(--card-background);
    color: var(--card-primary-color);
    font-family: var(--paper-font-body1_-_font-family, -apple-system, BlinkMacSystemFont, 'Roboto', sans-serif);
    font-size: var(--ma-font-size);
    box-shadow: var(--ma-shadow);
  }

  .card-container.horizontal {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
  }

  .card-title {
    font-size: var(--ma-font-large);
    font-weight: 600;
    color: var(--card-primary-color);
    margin: 0;
  }

  .player-selector {
    font-size: var(--ma-font-size);
    color: var(--card-secondary-color);
    background: none;
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: 4px;
    padding: 4px 8px;
    cursor: pointer;
  }

  .player-selector:focus {
    outline: none;
    border-color: var(--ma-player-active);
  }

  /* Album Art */
  .album-art-container {
    position: relative;
    border-radius: 8px;
    overflow: hidden;
    aspect-ratio: 1;
    max-height: 250px;
    background: var(--primary-background-color, #101010);
  }

  .album-art {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: var(--ma-transition);
  }

  .album-art.playing {
    animation: pulse 2s infinite;
  }

  @keyframes pulse {
    0%, 100% { transform: scale(1); }
    50% { transform: scale(1.02); }
  }

  .album-art-placeholder {
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 48px;
    color: var(--card-secondary-color);
    background: var(--primary-background-color, #101010);
  }
`;
