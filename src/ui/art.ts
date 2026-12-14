// The two eyepieces share their bridge with the relay bolt.
const glyphs = {
  relay:'<path d="M2 8h8l-2 8H4zM15 8h7l-3 8h-6zM10 11h4M14 3 9 12h5l-4 9" />',
  back:'<path d="M19 12H4m7-7-7 7 7 7"/>',
  next:'<path d="m5 5 7 7-7 7m8-14 7 7-7 7" />',
  team:'<circle cx="12" cy="6" r="3"/><circle cx="4" cy="9" r="2"/><circle cx="20" cy="9" r="2"/><path d="M6 21v-3a6 6 0 0 1 12 0v3H6Zm-5-2v-2q0-4 4-4m18 6v-2q0-4-4-4"/>',
  quest:'<path d="M3 3h4l12 13-3 3L3 7Zm18 0h-4l-4 4 3 3 5-3ZM3 21l4-4m1-5-3 3 4 4 3-3m9 5-4-4m-3 4 7-7M3 14l7 7"/>',
  play:'<path fill="currentColor" stroke="none" d="M6 3 21 12 6 21Z"/>',
  train:'<circle cx="12" cy="12" r="8"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/><circle cx="12" cy="12" r="2"/>',
  settings:'<path d="M3 6h5m4 0h9M3 18h9m4 0h5M3 12h11m4 0h3"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>',
  book:'<path d="M2 4q6-2 10 1 4-3 10-1v15q-5-2-10 1-5-3-10-1ZM12 5v15"/>',
  check:'<path d="m3 13 5 5L21 5"/>',
  swap:'<path d="M3 8h17l-4-4m5 12H4l4 4"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  pause:'<path d="M6 4h3v16H6zm9 0h3v16h-3z" fill="currentColor"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.5"/>',
  star:'<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" fill="currentColor" stroke="none"/>',
  volume:'<path d="M3 9h3l6-5v16l-6-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14"/>',
  muted:'<path d="M3 9h3l6-5v16l-6-5H3Zm13 0 6 6m0-6-6 6"/>',
  potion:'<path d="M8 3h8v3H8zM9 6v3a7 7 0 1 0 6 0V6m-3 6v5m-2.5-2.5h5"/>',
  guard:'<path d="M3 6 12 2l9 4c0 8-3 12-9 16C6 18 3 14 3 6Zm9-3v18"/>',
  dodge:'<path d="M2 8h6m-7 4h5m-4 4h6m4-11 8 7-8 7m-2-9 2 2-2 2"/>',
  full:'<path d="M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5"/>',
  time:'<circle cx="12" cy="13" r="8"/><path d="M10 2h4m-2 3V2m0 6v6l3 1"/>',
  hp:'<path d="M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6Z" fill="currentColor"/>',
  bolt:'<path d="M12 2 4 14h7l-2 8L20 9h-7l3-7Z" fill="currentColor" stroke="none"/>',
}
export type Icon = keyof typeof glyphs
export function icon(name:Icon) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2">${glyphs[name]}</svg>`
}

export function logo() {
  // Hand-lettered メガネリレー with an inline baton in the final stroke.
  return `<h1 class="logotype" aria-label="メガネリレー"><svg viewBox="0 0 600 140" role="img" aria-label="メガネリレー">
    <defs><g id="logomark">
      <path d="M5 20 20 5 56 30 69 0H95L75 46 99 63 84 81 61 64Q41 84-2 92V69Q27 63 43 50Z"/>
      <path d="M104 17H133L135 0H159L157 17H194L188 73Q186 91 169 91H143L147 70H160Q165 70 166 65L169 39H153Q146 81 99 93L102 69Q124 61 129 39H102Z M164-6h11v18h-11ZM180-6h11v18h-11Z"/>
      <path fill-rule="evenodd" d="M202 13H235V0H259V13H291V31L268 48 296 63V88L258 67V92H234V67L198 82V57L250 34H202Z"/>
      <g fill="var(--lemon)">
        <path d="M307 0H332V54H307ZM359 0H385V43Q385 88 316 94V70Q359 66 359 41Z"/>
        <path d="M400 0H426V64Q459 58 467 22H493Q481 88 400 92Z"/>
        <path d="M500 34H585L574 57H500ZM592 34H601L590 57H581Z"/>
      </g>
    </g></defs>
    <g transform="translate(25 13) skewX(-12)" stroke-linejoin="round">
      <use href="#logomark" stroke="#090a0d" stroke-width="10" transform="translate(2 4)"/>
      <use href="#logomark" fill="#fff" />
    </g>
    <path d="M11 121H140L135 131H6ZM447 121H563L558 131H442ZM452 121H464L459 131H447Z" fill="var(--lemon)"/>
    <text x="295" y="137" text-anchor="middle" textLength="270" lengthAdjust="spacingAndGlyphs" fill="#fff" font-family="Barlow,Arial,sans-serif" font-weight="800" font-size="31" style="letter-spacing:5px" transform="skewX(-11) translate(23 0)">MEGANE RELAY</text>
  </svg></h1>`
}
