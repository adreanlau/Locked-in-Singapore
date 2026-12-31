// Little hand-drawn icons in the game's style: pastel fills, a soft plum outline, round corners.
// Each is a 24x24 SVG string, so it can go straight into innerHTML.
const INK = '#6e3b55';
const O = `stroke="${INK}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (body, label = '') => `<svg class="icn" viewBox="0 0 24 24" width="24" height="24" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${body}</svg>`;

// a kitty head in a 12 x 11 box, for friends / profile
const kitty = (fill, ear = '#ff9cc0') => `<path d="M1 6 L1.6 .8 L4.6 3.3 Q6 2.9 7.4 3.3 L10.4 .8 L11 6 Q11 10.6 6 10.6 Q1 10.6 1 6 Z" fill="${fill}" ${O}/>
  <path d="M2.3 2.7 L2.6 4.6 L3.7 3.8 Z M9.7 2.7 L9.4 4.6 L8.3 3.8 Z" fill="${ear}"/>
  <circle cx="4.1" cy="6.3" r=".85" fill="${INK}"/><circle cx="7.9" cy="6.3" r=".85" fill="${INK}"/>
  <ellipse cx="2.9" cy="7.9" rx="1" ry=".6" fill="#ff8fb0" opacity=".75"/><ellipse cx="9.1" cy="7.9" rx="1" ry=".6" fill="#ff8fb0" opacity=".75"/>
  <path d="M5.4 7.7 Q6 8.4 6.6 7.7" fill="none" stroke="${INK}" stroke-width=".8" stroke-linecap="round"/>`;
const heart = (x, y, s, fill = '#ff8fb8', stroke = true) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 3 C-4 0 -3.2 -3 -1.5 -3 C-.6 -3 0 -2.3 0 -1.6 C0 -2.3 .6 -3 1.5 -3 C3.2 -3 4 0 0 3Z" fill="${fill}" ${stroke ? `stroke="${INK}" stroke-width="${(1.2 / s).toFixed(2)}" stroke-linejoin="round"` : ''}/>`;
function gear(cx, cy, R, r, n) {
  let d = ''; const w1 = .2, w2 = .34;
  for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2, p = (ang, rad) => `${(cx + Math.cos(ang) * rad).toFixed(2)} ${(cy + Math.sin(ang) * rad).toFixed(2)}`;
    d += `${k ? 'L' : 'M'}${p(a - w2, r)} L${p(a - w1, R)} L${p(a + w1, R)} L${p(a + w2, r)} `;
  }
  return d + 'Z';
}
const note = (fill, bar = fill) => `<path d="M9.6 17 V5.6 L19.6 3 V15" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M9.6 5.6 L19.6 3 V6.4 L9.6 9 Z" fill="${bar}" ${O}/>
  <ellipse cx="7" cy="17.4" rx="3.1" ry="2.4" transform="rotate(-20 7 17.4)" fill="${fill}" ${O}/>
  <ellipse cx="17" cy="15.4" rx="3.1" ry="2.4" transform="rotate(-20 17 15.4)" fill="${fill}" ${O}/>`;

export const ICON = {
  // another player: more, report, block. Settings: delete my account
  more: svg(`<circle cx="5" cy="12" r="2.3" fill="#ff8fb8" ${O}/><circle cx="12" cy="12" r="2.3" fill="#ffd76a" ${O}/><circle cx="19" cy="12" r="2.3" fill="#8fd8f0" ${O}/>`),
  flag: svg(`<path d="M6 21.200 V3.400" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M6.200 4.200 Q9.600 2.200 12.600 4 T19.400 4.200 L17.600 8.400 L19.400 12.800 Q15.800 14.600 12.600 12.800 T6.200 13 Z" fill="#ff8fb8" ${O}/><path d="M12.600 10.700 C10.200 9 10.700 7 11.800 7 C12.300 7 12.600 7.300 12.600 7.700 C12.600 7.300 12.900 7 13.400 7 C14.500 7 15 9 12.600 10.700Z" fill="#fff"/>`),
  block: svg(`<path d="M3.600 12 L4.400 2.800 L9 6 Q12 5.200 15 6 L19.600 2.800 L20.400 12 Q20.400 20.800 12 20.800 Q3.600 20.800 3.600 12 Z" fill="#ffe0ec" ${O}/><path d="M6.800 10.800 Q8 9.400 9.200 10.800 M14.800 10.800 Q16 9.400 17.200 10.800" fill="none" ${O}/><rect x="6.400" y="13.800" width="11.200" height="3.200" rx="1.600" fill="#ff5c96" ${O}/>`),
  trash: svg(`<path d="M5.600 7.600 H18.400 L17.400 19.200 Q17.200 21 15.400 21 H8.600 Q6.800 21 6.600 19.200 Z" fill="#d9ecff" ${O}/><path d="M4 7.400 H20 M9 7 V4.800 Q9 3.400 10.400 3.400 H13.600 Q15 3.400 15 4.800 V7" fill="none" ${O}/><path d="M12 17.200 C9.200 15.200 9.800 12.400 11.200 12.400 C11.700 12.400 12 12.800 12 13.200 C12 12.800 12.300 12.400 12.800 12.400 C14.200 12.400 14.800 15.200 12 17.200Z" fill="#ff8fb8"/>`),
  // a golden trophy with a heart: the leaderboard
  noads: svg(`<rect x="2.6" y="5" width="18.8" height="13" rx="3.2" fill="#c9f0ff" ${O}/><path d="M6.4 14.6 L8.2 9 L10 14.6 M6.9 13 H9.5 M12.2 9 V14.6 H13.6 Q16 14.6 16 11.8 Q16 9 13.6 9 Z" fill="none" ${O}/><path d="M4 20 L20 3.6" stroke="#ff5c96" stroke-width="2.4" stroke-linecap="round"/>`),
  trophy: svg(`<path d="M7 4.4 H4 Q2.4 4.4 2.6 6.4 Q3 10 7.6 11 M17 4.4 H20 Q21.6 4.4 21.4 6.4 Q21 10 16.4 11" fill="none" ${O}/><path d="M6.6 3 H17.4 V7.6 Q17.4 13.4 12 13.4 Q6.6 13.4 6.6 7.6 Z" fill="#ffd76a" ${O}/><path d="M8.4 4.6 V7.4 Q8.4 9.6 9.8 10.8" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".8"/><path d="M10.4 13.2 H13.6 L14.2 17 H9.8 Z" fill="#ffc23a" ${O}/><rect x="6.8" y="17" width="10.4" height="4" rx="1.4" fill="#ff9cc4" ${O}/>${heart(12, 8, .62, '#ff8fb8', false)}`),
  // a little pastel kick scooter: My rides
  ride: svg(`<rect x="14.6" y="3.6" width="2.2" height="13" rx="1.1" transform="rotate(14 15.7 10)" fill="#ff8fb8" ${O}/>
    <rect x="13.4" y="2.4" width="7.4" height="2.4" rx="1.2" fill="#ffe08a" ${O}/>
    <path d="M3.4 14.6 H15.4 A1.7 1.7 0 0 1 15.4 18 H4.6 Z" fill="#ffc4dc" ${O}/>
    <circle cx="5.6" cy="19.2" r="2.4" fill="#fff4e6" ${O}/><circle cx="16.6" cy="19.2" r="2.4" fill="#fff4e6" ${O}/>
    <path d="M6.4 5.2 L7 7 L8.8 7.6 L7 8.2 L6.4 10 L5.8 8.2 L4 7.6 L5.8 7 Z" fill="#ffe08a" ${O}/>`),
  friends: svg(`<g transform="translate(10 2.6) scale(1.05)">${kitty('#ffe08a', '#ffb86b')}</g><g transform="translate(1.2 8) scale(1.15)">${kitty('#ffc4dc')}</g>`),
  profile: svg(`<g transform="translate(2.4 3.6) scale(1.6)">${kitty('#ffcf94')}<path d="M6 3.5 V5 M4.6 3.7 L4.8 4.8 M7.4 3.7 L7.2 4.8" fill="none" stroke="#e8894a" stroke-width=".75" stroke-linecap="round"/></g>`), // our orange tabby
  travel: svg(`<path d="M12 2.4 C6.6 2.4 4 6.4 4 10 C4 13.6 7.6 15.6 9.8 17.6 H14.2 C16.4 15.6 20 13.6 20 10 C20 6.4 17.4 2.4 12 2.4 Z" fill="#ffc4dc" ${O}/>
    <path d="M12 2.4 C9.6 4.6 9.2 13 9.8 17.6 H14.2 C14.8 13 14.4 4.6 12 2.4 Z" fill="#ffe08a" ${O}/>
    <path d="M9.9 17.6 L10.4 19.6 M14.1 17.6 L13.6 19.6" fill="none" ${O}/><rect x="9.4" y="19.4" width="5.2" height="3.2" rx="1" fill="#f0b47e" ${O}/>`),
  // a pastel camera with a heart on the lens, and a round timer
  camera: svg(`<path d="M8 6.6 L9.2 4.4 H14.8 L16 6.6 Z" fill="#ffe08a" ${O}/><rect x="2.6" y="6.4" width="18.8" height="13.4" rx="3.6" fill="#ffc4dc" ${O}/><circle cx="12" cy="13" r="4.6" fill="#fff" ${O}/><circle cx="12" cy="13" r="2.7" fill="#a9dcff" stroke="none"/>${heart(12, 13.1, .52, '#ff7fae', false)}<circle cx="18.2" cy="9.4" r="1" fill="${INK}"/>`),
  timer: svg(`<path d="M9.8 2.8 H14.2 M12 2.8 V5.4 M18.4 5.6 L19.8 7" fill="none" ${O}/><circle cx="12" cy="13.2" r="8" fill="#fff" ${O}/><path d="M12 13.2 V8 A5.2 5.2 0 0 1 17.2 13.2 Z" fill="#ff9cc4"/><path d="M12 8.6 V13.2 H15.4" fill="none" ${O}/>`),
  save: svg(`<path d="M12 3.4 V14 M7.6 9.8 L12 14.2 L16.4 9.8 M4.4 15.4 V18.4 Q4.4 20.4 6.4 20.4 H17.6 Q19.6 20.4 19.6 18.4 V15.4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`),
  music: svg(note('#ff9cc4', '#ffc4dc')),
  muted: svg(`<g opacity=".55">${note('#e6d6de')}</g><path d="M4 4 L20 20" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/><path d="M4 4 L20 20" stroke="#ff5c96" stroke-width="2.2" stroke-linecap="round"/>`),
  settings: svg(`<path d="${gear(12, 12, 10, 7.4, 8)}" fill="#d4c0fa" ${O}/><circle cx="12" cy="12" r="4.4" fill="#fff" ${O}/>${heart(12, 12.2, .72, '#ff8fb8', false)}`),
  full: svg(`<rect x="3" y="3" width="18" height="18" rx="5" fill="#bfe4ff" ${O}/><path d="M7 10.4 V7 H10.4 M13.6 7 H17 V10.4 M17 13.6 V17 H13.6 M10.4 17 H7 V13.6" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${heart(12, 12.2, .55, '#ff8fb8', false)}`),
  unfull: svg(`<rect x="3" y="3" width="18" height="18" rx="5" fill="#bfe4ff" ${O}/><path d="M7 10 H10 V7 M14 7 V10 H17 M17 14 H14 V17 M10 17 V14 H7" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`),
  close: svg(`<path d="M7 7 L17 17 M17 7 L7 17" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`),
  gift: svg(`<rect x="4" y="10.5" width="16" height="10" rx="1.6" fill="#ffc4dc" ${O}/><rect x="3" y="7.4" width="18" height="4" rx="1.3" fill="#ff9cc4" ${O}/>
    <rect x="10.7" y="7.4" width="2.6" height="13.1" fill="#ffe08a" ${O}/><path d="M12 7.4 C9 3 5.6 4.6 7.6 7.4 Z M12 7.4 C15 3 18.4 4.6 16.4 7.4 Z" fill="#ffe08a" ${O}/>`),
  // a little golden bell with a pink bow: the notifications inbox
  bell: svg(`<path d="M12 3.4 C7.8 3.4 6.4 6.8 6.4 10 V13.6 L4.4 16.6 C4.1 17.1 4.4 17.6 5 17.6 H19 C19.6 17.6 19.9 17.1 19.6 16.6 L17.6 13.6 V10 C17.6 6.8 16.2 3.4 12 3.4 Z" fill="#ffe08a" ${O}/><path d="M9.6 17.8 Q12 21.8 14.4 17.8" fill="#ff9cc4" ${O}/><path d="M8.6 8.6 Q9.2 6.4 11 5.8" fill="none" stroke="#fff6c8" stroke-width="1.4" stroke-linecap="round"/><circle cx="12" cy="3" r="1.3" fill="#ff9cc4" ${O}/>`),
  // a pink backpack with a paw on the flap: quest finds and daily-reward items live in here
  bag: svg(`<path d="M8.6 6.4 V5.2 Q8.6 2.6 12 2.6 Q15.4 2.6 15.4 5.2 V6.4" fill="none" ${O}/><rect x="4.4" y="6" width="15.2" height="15" rx="4.2" fill="#ffc4dc" ${O}/>
    <path d="M4.4 11.4 Q4.4 6 9 6 H15 Q19.6 6 19.6 11.4 Q12 14.4 4.4 11.4 Z" fill="#ff9cc4" ${O}/><rect x="8" y="15" width="8" height="4.2" rx="1.6" fill="#ffe08a" ${O}/>
    <ellipse cx="12" cy="10.6" rx="1.3" ry="1.1" fill="#fff"/><circle cx="10.3" cy="8.9" r=".55" fill="#fff"/><circle cx="12" cy="8.4" r=".55" fill="#fff"/><circle cx="13.7" cy="8.9" r=".55" fill="#fff"/>`),
  // daily reward: a little calendar page with a gift bow on top
  daily: svg(`<rect x="3.4" y="5.4" width="17.2" height="15.4" rx="2.6" fill="#fff6e0" ${O}/><path d="M3.4 8 Q3.4 5.4 6 5.4 H18 Q20.6 5.4 20.6 8 V10 H3.4 Z" fill="#ff9cc4" ${O}/>
    <path d="M12 5.4 C9.4 1.6 6.4 3 8.2 5.4 Z M12 5.4 C14.6 1.6 17.6 3 15.8 5.4 Z" fill="#ffe08a" ${O}/>
    <path d="M12 13 L12.9 14.9 L15 15.2 L13.5 16.6 L13.9 18.7 L12 17.7 L10.1 18.7 L10.5 16.6 L9 15.2 L11.1 14.9 Z" fill="#ffd35a" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>`),
  // Wonder Vault tabs
  pc: svg(`<path d="M4 15.4 C4 9.4 7.4 6 12 6 C16.6 6 20 9.4 20 15.4 Z" fill="#ff9cc4" ${O}/><path d="M12 6 C11 9 11 12.6 12 15.4" fill="none" ${O}/><path d="M10.5 15.4 H21 C22.6 15.4 22.6 18 21 18 H10.5 C9.3 18 9.3 15.4 10.5 15.4 Z" fill="#ff5c96" ${O}/><circle cx="12" cy="5.4" r="1.4" fill="#ffe08a" ${O}/>`),
  pe: svg(`<path d="M3.4 11.6 L1.8 9.4 M20.6 11.6 L22.2 9.4 M10.8 12 Q12 10.6 13.2 12" fill="none" ${O}/><circle cx="7.2" cy="13" r="3.8" fill="#bfe4ff" ${O}/><circle cx="16.8" cy="13" r="3.8" fill="#bfe4ff" ${O}/><path d="M5.4 12 Q6 10.6 7.4 10.4 M15 12 Q15.6 10.6 17 10.4" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`),
  pm: svg(`<path d="M13.4 13.6 L20.4 21.2" stroke="${INK}" stroke-width="3.8" stroke-linecap="round"/><path d="M13.4 13.6 L20.4 21.2" stroke="#fff4e6" stroke-width="1.6" stroke-linecap="round"/><circle cx="10" cy="9.4" r="6.6" fill="#ffc4dc" ${O}/>
    <path d="M10 9.4 C10 8.2 11.8 8.2 11.8 9.6 C11.8 11.6 8.2 11.6 8.2 9.2 C8.2 6.4 13.6 6.4 13.6 9.8 C13.6 13.6 6.4 13.6 6.4 9" fill="none" stroke="#ff5c96" stroke-width="1.4" stroke-linecap="round"/>`),
  pb: svg(`<rect x="3.6" y="7" width="16.8" height="10" rx="2" fill="#d4c0fa" ${O}/><ellipse cx="4" cy="12" rx="2" ry="5" fill="#bba2f0" ${O}/><ellipse cx="20" cy="12" rx="2" ry="5" fill="#bba2f0" ${O}/><path d="M9 7.4 V16.6 M15 7.4 V16.6" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`),
  ps: svg(`<path d="M3 16 V10.4 C3 9.4 4 8.9 5 9.4 L8 11 C10 12 12 12 13 11 L14.6 10 C17.2 11 21 12.6 21 15.4 V16 Z" fill="#b6ecd0" ${O}/><rect x="2.4" y="16" width="19.2" height="3.2" rx="1.6" fill="#fff" ${O}/><path d="M8.6 12.2 L10 10.6 M11 12.4 L12.2 10.8" fill="none" ${O}/>`),
  // a whole outfit on a hanger
  set: svg(`<path d="M12 6.2 V5 a1.9 1.9 0 1 1 1.9 -1.9" fill="none" ${O}/><path d="M12 6 L20.6 11.4 H3.4 Z" fill="#ffd36a" ${O}/><path d="M7.4 11.4 H16.6 L15.4 15 L19 21.2 H5 L8.6 15 Z" fill="#ff9cc4" ${O}/>${heart(12, 17.6, .7, '#fff', false)}`),
  pt: svg(`<path d="M8 4 L3.6 6.6 L2.2 11 L6 12.2 V20.4 H18 V12.2 L21.8 11 L20.4 6.6 L16 4 C15 6.2 9 6.2 8 4 Z" fill="#ffe08a" ${O}/>${heart(12, 13.2, .85)}`),
  pp: svg(`<rect x="7" y="4" width="10" height="3.2" rx="1.2" fill="#ff9cc4" ${O}/><path d="M7 7.2 H17 L21 19 C17 20.6 7 20.6 3 19 Z" fill="#ffc4dc" ${O}/><path d="M10 7.6 L8.6 19.6 M14 7.6 L15.4 19.6" fill="none" stroke="#ff9cc4" stroke-width="1.3" stroke-linecap="round"/>`),
  pn: svg(`<path d="M4 3.6 C4 11.4 8 14.6 12 14.6 C16 14.6 20 11.4 20 3.6" fill="none" stroke="#e0a83a" stroke-width="1.8" stroke-linecap="round"/><circle cx="5.2" cy="9" r="1.2" fill="#fff" ${O}/><circle cx="18.8" cy="9" r="1.2" fill="#fff" ${O}/><circle cx="8.4" cy="13" r="1.2" fill="#fff" ${O}/><circle cx="15.6" cy="13" r="1.2" fill="#fff" ${O}/>${heart(12, 18.2, .95)}`),
  pr: svg(`<path d="M12 2.4 C12 1 14.4 1 14.4 2.6 C14.4 3.6 13.4 4 12.4 4.6" fill="none" ${O}/><path d="M7 9.2 L9.8 5 H14.2 L17 9.2 L12 20.6 Z" fill="#bfe4ff" ${O}/><path d="M7 9.2 H17 M9.8 5 L12 9.2 L14.2 5 M12 9.2 V20.6" fill="none" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/><path d="M9.2 8 L10.2 6.4" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`),
};
