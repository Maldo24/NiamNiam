/* Ilustraciones SVG del prototipo Ñam Ñam. */
export function art(kind) {
  const W = (bg, inner) =>
    `<svg viewBox="0 0 160 120" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="160" height="120" fill="${bg}"/><ellipse cx="80" cy="104" rx="58" ry="9" fill="#fff" opacity=".85"/>${inner}</svg>`;
  const cake = (body, fill, top, deco = '') =>
    `<rect x="38" y="54" width="84" height="46" rx="8" fill="${body}"/><rect x="38" y="74" width="84" height="6" fill="${fill}"/><path d="M38 62q0-10 10-10h64q10 0 10 10v4q-5 7-10 0-5 8-10 0-5 7-10 0-5 8-10 0-5 7-10 0-5 8-10 0-5 7-10 0-6 7-14 0z" fill="${top}"/>${deco}`;
  const cherry = (x, y) =>
    `<circle cx="${x}" cy="${y}" r="6" fill="#8E1B2C"/><path d="M${x} ${y - 6}q3-8 9-9" stroke="#3E5B2A" stroke-width="2" fill="none"/>`;
  switch (kind) {
    case 'choco':
      return W('#F3DCCB', cake('#5A2E1A', '#C88A4A', '#3B1C10', cherry(80, 46)));
    case 'tresleches':
      return W(
        '#F7EBD3',
        cake(
          '#F2D49B',
          '#FFF6E3',
          '#FFFDF8',
          `<circle cx="64" cy="50" r="3" fill="#E2A33C"/><circle cx="80" cy="48" r="3" fill="#E2A33C"/><circle cx="96" cy="50" r="3" fill="#E2A33C"/>`
        )
      );
    case 'selva':
      return W(
        '#EAD7D3',
        cake(
          '#4A2414',
          '#FFF3EA',
          '#FFFDFB',
          cherry(62, 46) + cherry(80, 44) + cherry(98, 46)
        )
      );
    case 'vainilla':
      return W(
        '#F6EED9',
        cake(
          '#F4DDA6',
          '#FFFFFF',
          '#FFF8EC',
          `<circle cx="80" cy="46" r="5" fill="#E58FA0"/>`
        )
      );
    case 'bday':
      return W(
        '#F3E1EE',
        cake(
          '#F7C6D4',
          '#FFFFFF',
          '#FFFFFF',
          `<rect x="62" y="34" width="5" height="18" rx="2" fill="#5B8BD6"/><rect x="78" y="30" width="5" height="22" rx="2" fill="#E2A33C"/><rect x="94" y="34" width="5" height="18" rx="2" fill="#5BB08A"/><path d="M64.5 27q3 4 0 7-3-3 0-7zM80.5 23q3 4 0 7-3-3 0-7zM96.5 27q3 4 0 7-3-3 0-7z" fill="#F29A38"/>`
        )
      );
    case 'brownie':
      return W(
        '#EBDDCF',
        `<rect x="34" y="62" width="44" height="34" rx="5" fill="#4A2616"/><rect x="34" y="62" width="44" height="8" rx="4" fill="#5E3420"/><rect x="82" y="62" width="44" height="34" rx="5" fill="#4A2616"/><rect x="82" y="62" width="44" height="8" rx="4" fill="#5E3420"/><rect x="58" y="34" width="44" height="30" rx="5" fill="#55301C"/><rect x="58" y="34" width="44" height="8" rx="4" fill="#6A3B24"/><circle cx="70" cy="50" r="3" fill="#C89A63"/><circle cx="88" cy="54" r="3" fill="#C89A63"/>`
      );
    case 'cheesecake':
      return W(
        '#F8E1E1',
        `<path d="M36 96 L124 96 L124 62 L36 78 Z" fill="#F7E3B5"/><path d="M36 78 L124 62 L124 54 L36 72 Z" fill="#C0392B" opacity=".85"/><path d="M36 96 L124 96 L124 90 L36 90 Z" fill="#C98E4E"/><circle cx="104" cy="52" r="7" fill="#C0392B"/>`
      );
    case 'alfajor':
      return W(
        '#F4E8D6',
        `<ellipse cx="80" cy="84" rx="40" ry="12" fill="#E9C98F"/><rect x="40" y="70" width="80" height="14" fill="#8A4B1E"/><ellipse cx="80" cy="70" rx="40" ry="12" fill="#F1D7A6"/><ellipse cx="80" cy="68" rx="30" ry="7" fill="#FFFFFF" opacity=".7"/>`
      );
    case 'cocoa':
      return W(
        '#EADBD0',
        `<path d="M50 50h52l-6 48H56z" fill="#FFFFFF"/><path d="M102 60q16 2 12 16-3 10-16 8" stroke="#FFFFFF" stroke-width="7" fill="none"/><ellipse cx="76" cy="50" rx="26" ry="6" fill="#5A2E1A"/><path d="M66 38q4-8 0-14M80 38q4-8 0-14" stroke="#B9A79B" stroke-width="3" fill="none" stroke-linecap="round"/>`
      );
    case 'coffee':
      return W(
        '#EADFD3',
        `<ellipse cx="80" cy="96" rx="40" ry="7" fill="#D8C3B0"/><path d="M52 54h52l-5 40H57z" fill="#FFFFFF"/><path d="M104 62q14 2 10 14-3 8-13 6" stroke="#FFFFFF" stroke-width="6" fill="none"/><ellipse cx="78" cy="54" rx="26" ry="6" fill="#8A5A3A"/><path d="M70 50q8-6 16 0" stroke="#F1E0CF" stroke-width="3" fill="none"/>`
      );
    case 'juice':
      return W(
        '#FBE0E4',
        `<path d="M58 34h44l-6 64H64z" fill="#FFFFFF" opacity=".9"/><path d="M60 50h40l-5 46H65z" fill="#E7637A"/><rect x="84" y="22" width="5" height="40" rx="2" fill="#4E9C7A" transform="rotate(12 86 42)"/><circle cx="104" cy="40" r="8" fill="#D8344F"/>`
      );
    case 'empanada':
      return W(
        '#F6E6C9',
        `<path d="M34 90q46-70 92 0z" fill="#E2A54F"/><path d="M38 88q42-60 84 0" stroke="#C17F2C" stroke-width="3" fill="none" stroke-dasharray="6 5"/><circle cx="70" cy="70" r="2" fill="#B86E21"/><circle cx="90" cy="66" r="2" fill="#B86E21"/>`
      );
    case 'sandwich':
      return W(
        '#EEF0DA',
        `<path d="M40 92 L120 92 L80 40 Z" fill="#F4D9A7"/><path d="M44 86 L116 86" stroke="#6BAE4F" stroke-width="6"/><path d="M48 80 L112 80" stroke="#E6B85C" stroke-width="5"/><path d="M54 74 L106 74" stroke="#D9534F" stroke-width="4"/>`
      );
    case 'pizza':
      return W(
        '#F8E3CF',
        `<circle cx="80" cy="70" r="38" fill="#E6A851"/><circle cx="80" cy="70" r="32" fill="#E9573F"/><circle cx="80" cy="70" r="30" fill="#F4C66B" opacity=".75"/><circle cx="68" cy="58" r="6" fill="#B23A2B"/><circle cx="92" cy="62" r="6" fill="#B23A2B"/><circle cx="76" cy="82" r="6" fill="#B23A2B"/><circle cx="96" cy="84" r="5" fill="#B23A2B"/>`
      );
    case 'capuchino':
      return W(
        '#E9DDD0',
        `<ellipse cx="80" cy="96" rx="40" ry="7" fill="#D8C3B0"/><path d="M50 50h60l-6 44H56z" fill="#FFFFFF"/><ellipse cx="80" cy="50" rx="30" ry="7" fill="#D7B48E"/><path d="M72 49q8-6 16 0q-8 5-16 0" fill="#FFF7EE"/>`
      );
    case 'icecream':
      return W(
        '#E3F1F4',
        `<path d="M64 66 L80 104 L96 66 Z" fill="#E2A54F"/><path d="M66 70 L94 70 M70 80 L90 80 M74 90 L86 90" stroke="#C17F2C" stroke-width="2"/><circle cx="72" cy="58" r="14" fill="#F7C6D4"/><circle cx="88" cy="58" r="14" fill="#FFF3D6"/><circle cx="80" cy="44" r="14" fill="#8A4B2A"/><circle cx="80" cy="30" r="4" fill="#C0392B"/>`
      );
    case 'burger':
      return W(
        '#F6E7D2',
        `<path d="M44 64q0-26 36-26t36 26z" fill="#E0A456"/><circle cx="66" cy="50" r="1.6" fill="#FFF3D6"/><circle cx="80" cy="46" r="1.6" fill="#FFF3D6"/><circle cx="94" cy="50" r="1.6" fill="#FFF3D6"/><rect x="42" y="64" width="76" height="6" rx="3" fill="#6BAE4F"/><rect x="44" y="70" width="72" height="6" rx="3" fill="#F2C94C"/><rect x="42" y="76" width="76" height="10" rx="5" fill="#6B3A22"/><path d="M44 88h72q0 12-12 12H56q-12 0-12-12z" fill="#E0A456"/>`
      );
    case 'fries':
      return W(
        '#FBE7D6',
        `<g fill="#F2C94C"><rect x="62" y="34" width="7" height="44" rx="2"/><rect x="72" y="28" width="7" height="50" rx="2"/><rect x="82" y="32" width="7" height="46" rx="2"/><rect x="92" y="38" width="7" height="40" rx="2"/></g><path d="M56 60h48l-6 40H62z" fill="#C0392B"/>`
      );
    default:
      return W(
        '#F3E6DA',
        `<circle cx="80" cy="64" r="26" fill="#E7CDB5"/>`
      );
  }
}

export const ART_KINDS = [
  'choco',
  'tresleches',
  'selva',
  'vainilla',
  'bday',
  'brownie',
  'cheesecake',
  'alfajor',
  'cocoa',
  'coffee',
  'juice',
  'empanada',
  'sandwich',
  'pizza',
  'capuchino',
  'icecream',
  'burger',
  'fries',
  'default',
];
