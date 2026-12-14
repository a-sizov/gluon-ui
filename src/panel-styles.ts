import { css } from 'lit'
import { centeredEdge } from './edge'

export const panelStyles = css`
  :host {
    display: block;
    width: 100%;
    min-width: 0;
    color: var(--gl-primary);
    font: var(--gl-font);
  }
  * {
    box-sizing: border-box;
  }
  .window {
    margin: 0 auto;
    overflow: hidden;
  }
  .panel {
    width: 820px;
    height: 520px;
    position: relative;
    transform-origin: top left;
    background: var(--gl-base);
    padding: 10px;
    border-radius: var(--gl-radius-window);
    overflow: hidden;
    user-select: none;
    -webkit-user-select: none;
    --edge: 1px solid var(--gl-auxiliary);
    --radius: var(--gl-radius-control);
    --preset: 230px;
    --map: 99px;
  }
  .mono {
    --map: 105px;
  }
  button,
  input {
    color: inherit;
    background: transparent;
    font: inherit;
    border: 0;
    border-radius: var(--radius);
    padding: 0;
  }
  input {
    user-select: text;
    -webkit-user-select: text;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: 30px;
    min-width: 30px;
    cursor: pointer;
  }
  button:where(:hover:enabled) {
    background: var(--gl-auxiliary);
    color: var(--gl-primary);
  }
  button:focus-visible,
  input:focus-visible,
  a:focus-visible {
    outline: 2px solid var(--gl-accent);
    outline-offset: -2px;
  }
  button:disabled {
    opacity: 0.33;
    cursor: default;
  }
  button.small {
    width: 20px;
    min-width: 20px;
    height: 20px;
  }
  .space {
    flex: 1;
  }
  .accent,
  a {
    color: var(--gl-accent);
    text-decoration: none;
  }
  a:hover {
    text-decoration: underline;
  }
  .dim {
    opacity: var(--gl-opacity-primary);
  }
  .top,
  .top .buttons,
  .toolbar,
  .tools,
  .support,
  .between,
  .bar,
  .title,
  .arrows,
  .learn {
    display: flex;
    align-items: center;
  }
  .top,
  .toolbar {
    height: 40px;
    padding-bottom: 10px;
  }
  .top .vintage {
    width: 115px;
  }
  .mono .top .vintage {
    width: 127px;
  }
  .top gl-knob[small] {
    margin-right: 10px;
  }
  .top gl-logo {
    margin-right: 10px;
  }
  .vintage,
  .map-launch {
    padding: 0 10px 0 5px;
  }
  .map-launch {
    width: var(--map);
  }
  .top .vintage[aria-pressed='true'],
  .rate[aria-expanded='true'],
  .map-launch[aria-pressed='true'],
  .delta[aria-pressed='true'],
  .primary {
    background: var(--gl-accent);
    color: var(--gl-primary-inverted);
  }
  .primary {
    width: 100px;
  }
  .toolbar {
    gap: 10px;
  }
  .preset {
    width: var(--preset);
    padding: 0 10px;
    justify-content: space-between;
    background: var(--gl-background);
    outline: var(--edge);
  }
  .panel:not(.mono) :is(.preset, .presets button) {
    position: relative;
    isolation: isolate;
  }
  .panel:not(.mono) :is(.preset:not(:focus-visible), .presets, .rates) {
    outline: none;
  }
  .panel:not(.mono) :is(.preset, .presets, .rates)::after {
    content: '';
    position: absolute;
    pointer-events: none;
    ${centeredEdge}
  }
  .preset span,
  .presets button {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tools {
    flex: 1;
  }
  .toolbar gl-selector {
    --item-height: 30px;
    --item-width: 30px;
  }
  .toolbar gl-meter {
    width: 120px;
    gap: 6px;
    align-self: center;
  }
  .controls {
    display: grid;
    grid-template-columns: 120px 220px 220px 120px 120px;
    background: var(--gl-background);
    border-radius: var(--radius);
  }
  .controls > * {
    position: relative;
  }
  .controls > *::before {
    content: '';
    position: absolute;
    inset: -1px 0;
    border: var(--edge);
    border-left: 0;
    pointer-events: none;
  }
  .controls > :first-child::before {
    left: -1px;
    border-left: var(--edge);
    border-radius: var(--radius) 0 0 var(--radius);
  }
  .controls > :last-child::before {
    right: -1px;
    border-radius: 0 var(--radius) var(--radius) 0;
  }
  .controls > [data-inactive]::before {
    opacity: var(--gl-opacity-secondary);
  }
  /* The active neighbour owns the shared edge, even when it is on the right. */
  .controls > [data-inactive]:has(+ :not([data-inactive]))::before {
    border-right: 0;
  }
  .controls > [data-inactive] + :not([data-inactive])::before {
    left: -1px;
    border-left: var(--edge);
  }
  section {
    display: grid;
    justify-items: center;
    text-align: center;
    padding: 10px;
    width: 100%;
    height: 420px;
    grid-template-rows: 20px repeat(3, 100px);
    grid-template-columns: 100px;
    row-gap: 20px;
  }
  section gl-selector {
    margin-top: 5px;
  }
  section.compression {
    grid-template-columns: 100px 100px;
  }
  .title {
    grid-column: 1/-1;
    width: 100%;
    justify-content: space-between;
  }
  .makeup {
    position: relative;
  }
  .makeup gl-button {
    position: absolute;
    top: 0;
    right: 5px;
  }
  .meter {
    grid-template-columns: 200px;
    grid-template-rows: 20px 120px 110px auto;
    row-gap: 10px;
  }
  .readout {
    contain: layout paint;
    display: grid;
    grid-template-rows: var(--gl-typography-readout-size) var(--gl-typography-body-line-height);
    margin-top: 10px;
  }
  .readout output {
    font-variant-numeric: tabular-nums;
    font-weight: var(--gl-typography-readout-style);
    font-size: var(--gl-typography-readout-size);
    line-height: var(--gl-typography-readout-line-height);
  }
  .readout span {
    font: var(--gl-font);
    opacity: var(--gl-opacity-primary);
  }
  .curve {
    width: 80px;
    height: 80px;
    align-self: center;
    border-radius: var(--radius);
    background: var(--gl-base);
  }
  .mono .curve,
  .mono gl-gauge {
    clip-path: polygon(
      5px 0,
      calc(100% - 5px) 0,
      100% 5px,
      100% calc(100% - 5px),
      calc(100% - 5px) 100%,
      5px 100%,
      0 calc(100% - 5px),
      0 5px
    );
  }
  .popup,
  .dialog,
  .map {
    background: var(--gl-background);
    border-radius: var(--radius);
  }
  .popup {
    position: absolute;
    outline: var(--edge);
    z-index: 1;
  }
  .presets {
    left: 10px;
    top: 85px;
    width: var(--preset);
    padding: 5px 0;
  }
  .presets button {
    display: block;
    padding: 0 calc(var(--gl-spacing-dropdown-outer-x) + var(--gl-spacing-dropdown-inner-x));
    width: 100%;
    text-align: left;
  }
  .mono .presets button:hover:enabled,
  .mono .preset:hover:enabled {
    background: var(--gl-auxiliary);
    color: var(--gl-primary);
    background-clip: padding-box;
    box-shadow:
      inset 0 0 0 var(--gl-spacing-dropdown-outer-y) var(--gl-background),
      inset var(--gl-spacing-dropdown-outer-x) 0 var(--gl-background),
      inset calc(-1 * var(--gl-spacing-dropdown-outer-x)) 0 var(--gl-background);
  }
  .panel:not(.mono) :is(.presets button, .preset):hover:enabled {
    background: var(--gl-background);
    color: var(--gl-primary);
  }
  .panel:not(.mono) :is(.presets button, .preset):hover:enabled::before {
    content: '';
    position: absolute;
    z-index: -1;
    inset: var(--gl-border-classic);
    border-radius: calc(var(--gl-radius-control) - var(--gl-border-classic));
    background: var(--gl-auxiliary);
    pointer-events: none;
  }
  .user {
    position: relative;
    background:
      linear-gradient(var(--gl-auxiliary), var(--gl-auxiliary)) center top/calc(100% - 20px) 1px
        no-repeat,
      linear-gradient(var(--gl-auxiliary), var(--gl-auxiliary)) center bottom/calc(100% - 20px) 1px
        no-repeat;
    max-height: 150px;
    overflow: auto;
    scrollbar-width: thin;
  }
  .presets form {
    padding: 0 10px;
  }
  .presets form button {
    padding: 0;
  }
  .curve[aria-disabled='true'] {
    opacity: var(--gl-opacity-secondary);
  }
  section:has(.delta:disabled) .type-label,
  section[aria-disabled='true'] .title span,
  .meter[aria-disabled='true'] > :not(.meter-range),
  .meter[aria-disabled='true'] .meter-range span {
    opacity: var(--gl-opacity-secondary);
  }
  .learn {
    padding-right: 5px;
  }
  .learn gl-map-value {
    width: 50px;
  }
  form {
    display: flex;
    height: 30px;
    align-items: center;
  }
  form input {
    width: 100%;
    min-width: 0;
    background: var(--gl-base);
    padding: 0 5px;
  }
  form button {
    max-width: 45px;
    text-align: center !important;
  }
  .rates {
    right: 70px;
    top: 45px;
    width: 150px;
    height: 171px;
    display: grid;
    grid-template-columns: 60px 60px;
    column-gap: 10px;
    text-align: center;
    padding: 0 10px 10px;
  }
  .rates > div:first-child {
    grid-column: 1/-1;
    height: 31px;
    line-height: 30px;
    border-bottom: var(--edge);
  }
  .rates .choice span {
    display: block;
    opacity: 0.66;
    line-height: 30px;
  }
  .map {
    display: flex;
    flex-direction: column;
    height: 460px;
    overflow: hidden;
    border: var(--edge);
  }
  .bar {
    background: var(--gl-base);
    height: 30px;
    padding: 0 10px;
    gap: 10px;
  }
  .map .bar {
    flex-shrink: 0;
    background: var(--gl-background);
  }
  .count {
    display: block;
    min-width: 20px;
    padding-inline: 4px;
    text-align: center;
    background: var(--gl-base);
    border-radius: var(--radius);
  }
  .map-scroll {
    min-height: 0;
    flex: 1;
    overflow-y: auto;
    scrollbar-width: none;
    overscroll-behavior-y: contain;
    scroll-padding-top: 61px;
  }
  .map-scroll::-webkit-scrollbar {
    display: none;
  }
  .map-scroll:focus-visible {
    outline: 1px solid var(--gl-accent);
    outline-offset: -1px;
  }
  .global {
    position: sticky;
    top: 0;
    z-index: 1;
    height: 61px;
    display: grid;
    gap: 5px;
    padding: 7.5px 0;
    border-top: var(--edge);
    background: var(--gl-base);
  }
  .grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) repeat(5, 50px) 75px repeat(6, 40px) 73px;
    align-items: center;
    text-align: center;
    white-space: nowrap;
  }
  .grid > span:first-child {
    text-align: left;
    padding-left: 10px;
  }
  .track-name {
    padding-right: 5px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .global .grid:last-child > :last-child {
    padding-right: 5px;
  }
  .global span {
    opacity: 0.78;
    font: var(--gl-caption-font);
  }
  .arrows,
  .learn {
    justify-content: center;
    gap: 0;
  }
  .arrows button:last-child gl-icon {
    transform: rotate(180deg);
  }
  .arrows gl-icon {
    width: 16px;
    height: 16px;
  }
  .instance {
    height: 30px;
  }
  .instance:nth-child(odd) {
    background: var(--gl-base);
  }
  .instance button {
    height: 20px;
    justify-self: center;
    min-width: 20px;
  }
  .instance button:not(.small) {
    padding: 0 4px;
  }
  .instance gl-meter {
    width: 58px;
    margin-left: 5px;
    justify-self: start;
  }
  .scrim,
  .dialog {
    /* Keep the modal and backdrop above sticky map headers and popups. */
    z-index: 2;
  }
  .scrim {
    position: absolute;
    inset: 0;
    background: color-mix(in srgb, var(--gl-base) 85%, transparent);
  }
  .dialog {
    position: absolute;
    top: 40px;
    left: 140px;
    width: 540px;
    height: 440px;
    border: var(--edge);
    box-shadow: 0 8px 24px #0006;
    overflow: hidden;
  }
  .content {
    padding: 10px;
  }
  .group {
    display: grid;
    gap: 5px;
  }
  .content .choice {
    display: grid;
    grid-template-columns: 90px auto;
    align-items: center;
    height: 20px;
  }
  .theme {
    --item-width: 90px;
  }
  .between {
    justify-content: space-between;
  }
  .support {
    gap: 10px;
  }
  hr {
    border: 0;
    border-top: var(--edge);
    margin: 10px 0;
  }
  @media (prefers-reduced-motion: no-preference) {
    .popup,
    .dialog,
    .map,
    .controls {
      animation: appear 0.11s ease-out;
    }
    @keyframes appear {
      from {
        opacity: 0.5;
      }
      to {
        opacity: 1;
      }
    }
  }
`
