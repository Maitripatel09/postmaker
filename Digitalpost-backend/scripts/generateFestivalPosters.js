/**
 * generateFestivalPosters.js
 * Generates original, festival-specific 800x800 poster artwork (HTML+SVG -> JPEG via headless Chrome),
 * uploads them to Cloudinary (aeonotef), and updates MongoDB Template records.
 */

require('dotenv').config();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { Buffer } = require('node:buffer');
const { spawn } = require('child_process');
const mongoose = require('mongoose');
const Template = require('../src/models/Template');
const festivalInventory = require('../src/data/festivalInventory.json');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const OUTPUT_DIR = path.resolve(__dirname, '..', 'src', 'data', 'templates', 'festivals');
const MANIFEST_PATH = path.resolve(__dirname, '..', 'src', 'data', 'generatedFestivalPosters.json');

// Featured festivals get 3 distinct visual variants so Dashboard rows are full (no blank filler boxes)
const FEATURED_KEYS = new Set([
  'holi',
  'diwali',
  'republic-day',
  'independence-day',
  'vasant-panchami',
  'womens-day',
  'makar-sankranti',
  'christmas',
  'english-new-year',
  'gujarati-new-year',
  'dhanteras',
  'maha-shivratri',
  'ganesh-chaturthi',
  'navratri',
  'raksha-bandhan',
  'janmashtami',
  'eid-ul-fitr',
  'gandhi-jayanti',
  'world-aids-day',
  'bhai-dooj',
  'dussehra',
]);

// ---------- SVG MOTIFS & THEMES ----------

function getThemeForFestival(key, name, rawType, variant = 1) {
  const k = (key || '').toLowerCase();
  const n = (name || '').toLowerCase();
  const t = (rawType || '').toLowerCase();

  // HOLI
  if (k.includes('holi') || n.includes('holi') || k.includes('dhuleti')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 20% 20%, #ff2e93 0%, #ff8c00 35%, #6a00f4 75%, #240046 100%)', accent: '#FFE600', text: '#FFFFFF', sub: 'FESTIVAL OF COLORS & JOY', motif: 'holi' },
      { bg: 'linear-gradient(135deg, #00c9ff 0%, #92fe9d 30%, #ff4b8b 70%, #8e2de2 100%)', accent: '#FFFFFF', text: '#FFFFFF', sub: 'SPREAD LOVE & VIBRANT COLORS', motif: 'holi' },
      { bg: 'radial-gradient(circle at 80% 25%, #ffbe0b 0%, #fb5607 35%, #ff006e 70%, #3a0ca3 100%)', accent: '#FFF3B0', text: '#FFFFFF', sub: 'CELEBRATE THE COLORS OF SPRING', motif: 'holi' },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // DIWALI / DHANTERAS / KALI CHAUDAS
  if (k.includes('diwali') || k.includes('deepavali') || k.includes('dhanteras') || k.includes('kali-chaudas') || k.includes('govardhan')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 35%, #7b1113 0%, #450608 55%, #1a0203 100%)', accent: '#FFD166', text: '#FFF5D6', sub: 'FESTIVAL OF LIGHTS & PROSPERITY', motif: 'diya' },
      { bg: 'linear-gradient(160deg, #2b0938 0%, #5c164e 50%, #9b2226 100%)', accent: '#FFC300', text: '#FFFFFF', sub: 'MAY LIGHT TRIUMPH OVER DARKNESS', motif: 'diya' },
      { bg: 'radial-gradient(circle at 50% 50%, #9e2a2b 0%, #540b0e 65%, #1d0405 100%)', accent: '#FFE082', text: '#FFF8E1', sub: 'SHUBH & PROSPEROUS CELEBRATIONS', motif: 'mandala' },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // REPUBLIC DAY / INDEPENDENCE DAY / GANDHI JAYANTI
  if (k.includes('republic') || k.includes('independence') || k.includes('gandhi')) {
    const palettes = [
      { bg: 'linear-gradient(180deg, #FF9933 0%, #FF9933 26%, #FFFFFF 36%, #FFFFFF 64%, #138808 74%, #138808 100%)', accent: '#000080', text: '#0B1D51', sub: 'PRIDE • UNITY • NATION', motif: 'tricolor', lightBg: true },
      { bg: 'linear-gradient(135deg, #0b132b 0%, #1c2541 55%, #3a506b 100%)', accent: '#FF9933', text: '#FFFFFF', sub: 'SALUTING THE SPIRIT OF INDIA', motif: 'tricolor' },
      { bg: 'radial-gradient(circle at 50% 30%, #fff8f0 0%, #ffe8cc 45%, #e6f4ea 100%)', accent: '#138808', text: '#0B1D51', sub: 'VANDE MATARAM • JAI HIND', motif: 'tricolor', lightBg: true },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // VASANT PANCHAMI
  if (k.includes('vasant') || k.includes('basant')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 30%, #ffd60a 0%, #fca311 55%, #b5651d 100%)', accent: '#FFFDF0', text: '#4A1800', sub: 'BLESSINGS OF KNOWLEDGE & WISDOM', motif: 'lotus', lightBg: true },
      { bg: 'linear-gradient(145deg, #ffb703 0%, #fb8500 60%, #9b2226 100%)', accent: '#FFF3B0', text: '#FFFFFF', sub: 'WELCOME THE GOLDEN SPRING', motif: 'lotus' },
      { bg: 'radial-gradient(circle at 50% 45%, #fff3b0 0%, #ffd166 50%, #e09f3e 100%)', accent: '#7F4F24', text: '#3D1E00', sub: 'SHUBH VASANT PANCHAMI', motif: 'mandala', lightBg: true },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // WOMEN'S DAY
  if (k.includes('women')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 35%, #9d4edd 0%, #5a189a 55%, #240046 100%)', accent: '#FFB3C6', text: '#FFFFFF', sub: 'CELEBRATING STRENGTH & GRACE', motif: 'floral' },
      { bg: 'linear-gradient(135deg, #ff758f 0%, #c9184a 55%, #590d22 100%)', accent: '#FFE5EC', text: '#FFFFFF', sub: 'EMPOWERED WOMEN EMPOWER WORLD', motif: 'floral' },
      { bg: 'radial-gradient(circle at 50% 40%, #f3e8ff 0%, #d8b4fe 55%, #7e22ce 100%)', accent: '#4C1D95', text: '#2E1065', sub: 'HONORING EVERY WOMAN', motif: 'crown', lightBg: true },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // MAKAR SANKRANTI / UTTARAYAN / PONGAL / LOHRI
  if (k.includes('sankranti') || k.includes('uttarayan') || k.includes('pongal') || k.includes('lohri')) {
    const palettes = [
      { bg: 'linear-gradient(180deg, #0077b6 0%, #00b4d8 50%, #90e0ef 100%)', accent: '#FFD166', text: '#FFFFFF', sub: 'SOAR HIGH WITH JOY • KAI PO CHE', motif: 'kite' },
      { bg: 'linear-gradient(135deg, #ff9f1c 0%, #ffbf69 45%, #2ec4b6 100%)', accent: '#FFFFFF', text: '#1D3557', sub: 'FESTIVAL OF HARVEST & SUNSHINE', motif: 'kite', lightBg: true },
      { bg: 'radial-gradient(circle at 50% 25%, #ffb703 0%, #023e8a 60%, #03045e 100%)', accent: '#FFD60A', text: '#FFFFFF', sub: 'HAPPY UTTARAYAN & SANKRANTI', motif: 'kite' },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // CHRISTMAS
  if (k.includes('christmas')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 35%, #b5171e 0%, #6a040f 60%, #370617 100%)', accent: '#FFD700', text: '#FFFFFF', sub: 'PEACE • LOVE • JOY TO THE WORLD', motif: 'christmas' },
      { bg: 'linear-gradient(160deg, #081c15 0%, #1b4332 55%, #2d6a4f 100%)', accent: '#FFD166', text: '#FFFFFF', sub: 'MERRY CHRISTMAS & WARM WISHES', motif: 'christmas' },
      { bg: 'radial-gradient(circle at 50% 30%, #1d3557 0%, #0b132b 70%, #000814 100%)', accent: '#FFE66D', text: '#FFFFFF', sub: 'SEASON OF MAGIC & BLESSINGS', motif: 'snow' },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // NEW YEAR
  if (k.includes('new-year') || k.includes('gudi-padwa') || k.includes('ugadi') || k.includes('vishu')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 30%, #1b263b 0%, #0d1b2a 60%, #02040a 100%)', accent: '#FFD700', text: '#FFFFFF', sub: 'NEW BEGINNINGS • BRIGHT HORIZONS', motif: 'fireworks' },
      { bg: 'linear-gradient(135deg, #3c096c 0%, #7b2cbf 50%, #ff9e00 100%)', accent: '#FFF3B0', text: '#FFFFFF', sub: 'CHEERS TO PROSPERITY & SUCCESS', motif: 'fireworks' },
      { bg: 'radial-gradient(circle at 50% 40%, #415a77 0%, #1b263b 60%, #0d1b2a 100%)', accent: '#F4A261', text: '#FFFFFF', sub: 'WISHING YOU A JOYOUS YEAR AHEAD', motif: 'fireworks' },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // EID / ISLAMIC
  if (k.includes('eid') || k.includes('muharram') || k.includes('ramadan') || k.includes('milad') || k.includes('hazarat')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 35%, #006d77 0%, #004e54 55%, #00292d 100%)', accent: '#FFD166', text: '#FFFFFF', sub: 'BLESSINGS, PEACE & HARMONY', motif: 'crescent' },
      { bg: 'linear-gradient(160deg, #064e3b 0%, #022c22 65%, #011813 100%)', accent: '#FDE68A', text: '#FFFFFF', sub: 'MAY THIS DAY BRING JOY & GRACE', motif: 'crescent' },
      { bg: 'radial-gradient(circle at 50% 30%, #1e3a8a 0%, #172554 65%, #090d24 100%)', accent: '#FBBF24', text: '#FFFFFF', sub: 'PEACE & BLESSINGS FOR ALL', motif: 'crescent' },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // SHIVRATRI
  if (k.includes('shivratri')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 35%, #312e81 0%, #1e1b4b 55%, #090821 100%)', accent: '#A5F3FC', text: '#FFFFFF', sub: 'HAR HAR MAHADEV • OM NAMAH SHIVAYA', motif: 'om' },
      { bg: 'linear-gradient(160deg, #0f172a 0%, #3b0764 60%, #090314 100%)', accent: '#FFD166', text: '#FFFFFF', sub: 'DIVINE GRACE OF LORD SHIVA', motif: 'om' },
      { bg: 'radial-gradient(circle at 50% 40%, #1e3a8a 0%, #0f172a 70%, #020617 100%)', accent: '#93C5FD', text: '#FFFFFF', sub: 'PEACE • DEVOTION • AWAKENING', motif: 'om' },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // GANESH CHATURTHI / SANKASHTI
  if (k.includes('ganesh') || k.includes('sankashti')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 35%, #c2410c 0%, #7c2d12 55%, #431407 100%)', accent: '#FDE047', text: '#FFFFFF', sub: 'GANPATI BAPPA MORYA', motif: 'lotus' },
      { bg: 'linear-gradient(135deg, #ea580c 0%, #b91c1c 60%, #450a0a 100%)', accent: '#FEF08A', text: '#FFFFFF', sub: 'WISDOM • PROSPERITY • GOOD FORTUNE', motif: 'mandala' },
      { bg: 'radial-gradient(circle at 50% 35%, #b91c1c 0%, #7f1d1d 60%, #3b0808 100%)', accent: '#FACC15', text: '#FFFFFF', sub: 'AUSPICIOUS BLESSINGS', motif: 'om' },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // NAVRATRI / DURGA / DUSSEHRA
  if (k.includes('navratri') || k.includes('durga') || k.includes('dussehra') || k.includes('ashtami')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 35%, #be185d 0%, #831843 55%, #3b0722 100%)', accent: '#FDE047', text: '#FFFFFF', sub: 'CELEBRATING SHAKTI & DEVOTION', motif: 'mandala' },
      { bg: 'linear-gradient(145deg, #db2777 0%, #7e22ce 55%, #3b0764 100%)', accent: '#FEF08A', text: '#FFFFFF', sub: 'JOY • DANCE • DIVINE BLESSINGS', motif: 'diya' },
      { bg: 'radial-gradient(circle at 50% 35%, #9f1239 0%, #4c0519 65%, #1f020a 100%)', accent: '#FBBF24', text: '#FFFFFF', sub: 'TRIUMPH OF GOOD OVER EVIL', motif: 'mandala' },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // RAKSHA BANDHAN / BHAI DOOJ
  if (k.includes('raksha') || k.includes('bhai')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 35%, #db2777 0%, #9d174d 55%, #500724 100%)', accent: '#FDE68A', text: '#FFFFFF', sub: 'BOND OF LOVE & PROTECTION', motif: 'floral' },
      { bg: 'linear-gradient(135deg, #f43f5e 0%, #be123c 55%, #4c0519 100%)', accent: '#FFF1F2', text: '#FFFFFF', sub: 'CELEBRATING SIBLING LOVE', motif: 'mandala' },
      { bg: 'radial-gradient(circle at 50% 40%, #fff1f2 0%, #fecdd3 55%, #e11d48 100%)', accent: '#881337', text: '#4C0519', sub: 'WARMTH • CARE • FOREVER BOND', motif: 'floral', lightBg: true },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // JANMASHTAMI
  if (k.includes('janmashtami')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 35%, #1d4ed8 0%, #1e3a8a 55%, #0f172a 100%)', accent: '#FDE047', text: '#FFFFFF', sub: 'JAI SHRI KRISHNA', motif: 'peacock' },
      { bg: 'linear-gradient(150deg, #0369a1 0%, #1e40af 55%, #312e81 100%)', accent: '#FEF08A', text: '#FFFFFF', sub: 'DIVINE JOY & MELODY', motif: 'peacock' },
      { bg: 'radial-gradient(circle at 50% 35%, #0f766e 0%, #1e3a8a 60%, #090d24 100%)', accent: '#FACC15', text: '#FFFFFF', sub: 'HAPPY KRISHNA JANMASHTAMI', motif: 'mandala' },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // WORLD AIDS DAY
  if (k.includes('aids')) {
    const palettes = [
      { bg: 'radial-gradient(circle at 50% 35%, #991b1b 0%, #450a0a 65%, #1f0404 100%)', accent: '#FCA5A5', text: '#FFFFFF', sub: 'AWARENESS • SOLIDARITY • HOPE', motif: 'ribbon' },
      { bg: 'linear-gradient(135deg, #dc2626 0%, #7f1d1d 60%, #18181b 100%)', accent: '#FFFFFF', text: '#FFFFFF', sub: 'UNITE FOR HEALTH & DIGNITY', motif: 'ribbon' },
      { bg: 'radial-gradient(circle at 50% 40%, #fef2f2 0%, #fee2e2 55%, #dc2626 100%)', accent: '#7F1D1D', text: '#450A0A', sub: 'END STIGMA • SPREAD CARE', motif: 'ribbon', lightBg: true },
    ];
    return palettes[(variant - 1) % palettes.length];
  }

  // DEFAULT / OTHER 60+ FESTIVALS DETERMINISTIC BY TYPE
  if (t.includes('national') || t.includes('government')) {
    return { bg: 'linear-gradient(145deg, #1e3a8a 0%, #0f172a 70%, #138808 100%)', accent: '#FF9933', text: '#FFFFFF', sub: 'NATIONAL OBSERVANCE', motif: 'tricolor' };
  }
  if (t.includes('international') || n.includes('day')) {
    return { bg: 'radial-gradient(circle at 50% 35%, #0284c7 0%, #0369a1 55%, #0c4a6e 100%)', accent: '#BAE6FD', text: '#FFFFFF', sub: 'GLOBAL OBSERVANCE & AWARENESS', motif: 'globe' };
  }
  if (n.includes('ekadashi') || n.includes('purnima') || n.includes('amavasya') || n.includes('pradosh') || n.includes('jayanti')) {
    return { bg: 'radial-gradient(circle at 50% 35%, #b45309 0%, #78350f 55%, #291203 100%)', accent: '#FDE68A', text: '#FFFFFF', sub: 'SACRED DAY OF DEVOTION & PEACE', motif: 'lotus' };
  }

  // Fallback warm festive mandala
  return { bg: 'radial-gradient(circle at 50% 35%, #6d28d9 0%, #4c1d95 55%, #1e1b4b 100%)', accent: '#FDE047', text: '#FFFFFF', sub: 'WARM WISHES & CELEBRATIONS', motif: 'mandala' };
}

function getMotifSvg(motif, accent) {
  switch (motif) {
    case 'holi':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <circle cx="150" cy="180" r="140" fill="#FF2E93" opacity="0.45"/>
          <circle cx="660" cy="190" r="160" fill="#00F5D4" opacity="0.4"/>
          <circle cx="130" cy="610" r="150" fill="#FEE440" opacity="0.4"/>
          <circle cx="670" cy="600" r="130" fill="#FF6B35" opacity="0.45"/>
          <circle cx="400" cy="210" r="95" fill="#FFFFFF" opacity="0.14"/>
          <g transform="translate(340,120) scale(1.2)">
            <path d="M50 10 C75 40 90 65 90 85 A40 40 0 1 1 10 85 C10 65 25 40 50 10 Z" fill="#FFE600" opacity="0.9"/>
            <path d="M25 65 C45 20 80 35 75 75" stroke="#FF2E93" stroke-width="6" fill="none" stroke-linecap="round"/>
            <circle cx="20" cy="25" r="10" fill="#00F5D4"/>
            <circle cx="85" cy="30" r="8" fill="#FF2E93"/>
            <circle cx="50" cy="5" r="7" fill="#FFFFFF"/>
          </g>
        </svg>`;
    case 'diya':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <circle cx="400" cy="220" r="180" fill="${accent}" opacity="0.1"/>
          <circle cx="400" cy="220" r="130" fill="${accent}" opacity="0.12"/>
          <g transform="translate(320,115)">
            <path d="M80 15 C98 48 106 68 106 86 A26 26 0 1 1 54 86 C54 68 62 48 80 15 Z" fill="#FF9F1C"/>
            <path d="M80 35 C90 55 95 68 95 79 A15 15 0 1 1 65 79 C65 68 70 55 80 35 Z" fill="#FFF3B0"/>
            <path d="M25 110 Q80 165 135 110 Q80 132 25 110 Z" fill="${accent}"/>
            <path d="M40 135 Q80 155 120 135" stroke="${accent}" stroke-width="4" fill="none"/>
          </g>
        </svg>`;
    case 'tricolor':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <circle cx="400" cy="215" r="78" stroke="#000080" stroke-width="6" fill="rgba(255,255,255,0.85)"/>
          <circle cx="400" cy="215" r="12" fill="#000080"/>
          ${Array.from({ length: 24 }, (_, i) => {
            const angle = (i * 15 * Math.PI) / 180;
            const x2 = 400 + 72 * Math.cos(angle);
            const y2 = 215 + 72 * Math.sin(angle);
            return `<line x1="400" y1="215" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#000080" stroke-width="2.5"/>`;
          }).join('')}
        </svg>`;
    case 'kite':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <circle cx="640" cy="140" r="70" fill="#FFD166" opacity="0.85"/>
          <g transform="translate(220,90) rotate(-18)">
            <polygon points="80,0 155,90 80,190 5,90" fill="#FF2E93" stroke="#FFFFFF" stroke-width="4"/>
            <line x1="80" y1="0" x2="80" y2="190" stroke="#FFFFFF" stroke-width="3"/>
            <path d="M5,90 Q80,60 155,90" stroke="#FFFFFF" stroke-width="3" fill="none"/>
            <polygon points="80,190 65,220 95,220" fill="#FFE600"/>
          </g>
          <g transform="translate(460,120) rotate(22) scale(0.8)">
            <polygon points="80,0 155,90 80,190 5,90" fill="#FFE600" stroke="#FFFFFF" stroke-width="4"/>
            <line x1="80" y1="0" x2="80" y2="190" stroke="#FFFFFF" stroke-width="3"/>
            <path d="M5,90 Q80,60 155,90" stroke="#FFFFFF" stroke-width="3" fill="none"/>
            <polygon points="80,190 65,220 95,220" fill="#06D6A0"/>
          </g>
        </svg>`;
    case 'christmas':
    case 'snow':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <g transform="translate(310,95)">
            <polygon points="90,15 145,85 35,85" fill="#2D6A4F"/>
            <polygon points="90,55 160,135 20,135" fill="#1B4332"/>
            <polygon points="90,95 175,185 5,185" fill="#081C15"/>
            <rect x="75" y="185" width="30" height="30" fill="#7F4F24"/>
            <polygon points="90,0 96,15 112,15 99,24 104,39 90,30 76,39 81,24 68,15 84,15" fill="#FFD700"/>
            <circle cx="70" cy="110" r="7" fill="#FF4D6D"/>
            <circle cx="115" cy="145" r="8" fill="#FFD700"/>
            <circle cx="55" cy="160" r="7" fill="#90E0EF"/>
          </g>
          <circle cx="140" cy="140" r="5" fill="#FFFFFF" opacity="0.8"/>
          <circle cx="670" cy="160" r="6" fill="#FFFFFF" opacity="0.8"/>
          <circle cx="210" cy="240" r="4" fill="#FFFFFF" opacity="0.7"/>
          <circle cx="600" cy="260" r="5" fill="#FFFFFF" opacity="0.7"/>
        </svg>`;
    case 'crescent':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <path d="M440 120 A95 95 0 1 0 495 275 A75 75 0 1 1 440 120 Z" fill="${accent}"/>
          <polygon points="480,155 487,172 505,172 490,182 496,200 480,189 464,200 470,182 455,172 473,172" fill="${accent}"/>
          <line x1="180" y1="0" x2="180" y2="140" stroke="${accent}" stroke-width="2" opacity="0.6"/>
          <polygon points="180,140 198,165 190,205 170,205 162,165" fill="${accent}" opacity="0.85"/>
          <line x1="620" y1="0" x2="620" y2="120" stroke="${accent}" stroke-width="2" opacity="0.6"/>
          <polygon points="620,120 638,145 630,185 610,185 602,145" fill="${accent}" opacity="0.85"/>
        </svg>`;
    case 'fireworks':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          ${[210, 590].map((cx, idx) => {
            const cy = idx === 0 ? 180 : 160;
            const col = idx === 0 ? '#FFD700' : '#FF4D6D';
            return Array.from({ length: 16 }, (_, i) => {
              const a = (i * 22.5 * Math.PI) / 180;
              return `<line x1="${cx + 15 * Math.cos(a)}" y1="${cy + 15 * Math.sin(a)}" x2="${cx + 85 * Math.cos(a)}" y2="${cy + 85 * Math.sin(a)}" stroke="${col}" stroke-width="3.5" stroke-linecap="round" opacity="0.85"/>`;
            }).join('');
          }).join('')}
        </svg>`;
    case 'lotus':
    case 'floral':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <g transform="translate(310,105)">
            <path d="M90 25 C120 70 120 125 90 155 C60 125 60 70 90 25 Z" fill="${accent}" opacity="0.95"/>
            <path d="M90 155 C135 125 155 75 135 45 C105 65 85 110 90 155 Z" fill="${accent}" opacity="0.8"/>
            <path d="M90 155 C45 125 25 75 45 45 C75 65 95 110 90 155 Z" fill="${accent}" opacity="0.8"/>
            <path d="M90 155 C155 150 180 110 165 85 C135 95 105 125 90 155 Z" fill="${accent}" opacity="0.65"/>
            <path d="M90 155 C25 150 0 110 15 85 C45 95 75 125 90 155 Z" fill="${accent}" opacity="0.65"/>
          </g>
        </svg>`;
    case 'peacock':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <g transform="translate(320,100)">
            <ellipse cx="80" cy="95" rx="58" ry="85" fill="#06D6A0" opacity="0.85"/>
            <ellipse cx="80" cy="90" rx="40" ry="60" fill="#118AB2"/>
            <ellipse cx="80" cy="85" rx="22" ry="34" fill="#073B4C"/>
            <circle cx="80" cy="82" r="11" fill="#FFD166"/>
          </g>
        </svg>`;
    case 'ribbon':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <g transform="translate(340,110)">
            <path d="M60 140 L20 200 L42 205 L68 160 L94 205 L116 200 L76 140 C105 100 105 40 68 15 C31 40 31 100 60 140 Z" fill="#EF4444" stroke="#FFFFFF" stroke-width="4"/>
          </g>
        </svg>`;
    case 'crown':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <g transform="translate(310,115)">
            <polygon points="15,140 30,45 70,95 90,25 110,95 150,45 165,140" fill="${accent}" stroke="#FFFFFF" stroke-width="4"/>
            <rect x="15" y="145" width="150" height="22" rx="6" fill="${accent}"/>
          </g>
        </svg>`;
    case 'om':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <circle cx="400" cy="205" r="95" stroke="${accent}" stroke-width="3" fill="rgba(255,255,255,0.06)"/>
          <circle cx="400" cy="205" r="78" stroke="${accent}" stroke-width="1.5" stroke-dasharray="6,6" fill="none"/>
          <text x="400" y="232" text-anchor="middle" font-size="95" fill="${accent}" font-family="serif">ॐ</text>
        </svg>`;
    case 'globe':
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <circle cx="400" cy="200" r="82" stroke="${accent}" stroke-width="4" fill="rgba(255,255,255,0.08)"/>
          <ellipse cx="400" cy="200" rx="38" ry="82" stroke="${accent}" stroke-width="3" fill="none"/>
          <line x1="318" y1="200" x2="482" y2="200" stroke="${accent}" stroke-width="3"/>
          <line x1="330" y1="160" x2="470" y2="160" stroke="${accent}" stroke-width="2"/>
          <line x1="330" y1="240" x2="470" y2="240" stroke="${accent}" stroke-width="2"/>
        </svg>`;
    case 'mandala':
    default:
      return `
        <svg viewBox="0 0 800 800" class="bg-svg">
          <circle cx="400" cy="205" r="98" stroke="${accent}" stroke-width="2.5" stroke-dasharray="10,6" fill="none" opacity="0.7"/>
          <circle cx="400" cy="205" r="70" stroke="${accent}" stroke-width="3" fill="rgba(255,255,255,0.07)"/>
          ${Array.from({ length: 12 }, (_, i) => {
            const a = (i * 30 * Math.PI) / 180;
            const x = 400 + 84 * Math.cos(a);
            const y = 205 + 84 * Math.sin(a);
            return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${accent}" opacity="0.85"/>`;
          }).join('')}
          <circle cx="400" cy="205" r="24" fill="${accent}" opacity="0.9"/>
        </svg>`;
  }
}

function buildPosterHtml(festival, variant = 1) {
  const theme = getThemeForFestival(festival.key, festival.name, festival.rawType, variant);
  const motifSvg = getMotifSvg(theme.motif, theme.accent);
  const displayName = festival.name.toUpperCase();
  const titleFontSize = displayName.length > 22 ? 42 : displayName.length > 14 ? 54 : 66;
  const boxBg = theme.lightBg ? 'rgba(255,255,255,0.72)' : 'rgba(0,0,0,0.32)';
  const borderColor = theme.accent;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 800px;
    height: 800px;
    overflow: hidden;
    background: ${theme.bg};
    font-family: 'Segoe UI', 'Roboto', Arial, sans-serif;
    position: relative;
  }
  .bg-svg {
    position: absolute;
    inset: 0;
    width: 800px;
    height: 800px;
    pointer-events: none;
  }
  .frame {
    position: absolute;
    inset: 28px;
    border: 3px solid ${borderColor};
    border-radius: 28px;
    box-shadow: inset 0 0 0 6px rgba(255,255,255,0.12);
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    align-items: center;
    padding: 48px 44px 120px 44px;
    text-align: center;
  }
  .pill {
    display: inline-block;
    padding: 8px 24px;
    border-radius: 999px;
    border: 1.5px solid ${borderColor};
    background: ${boxBg};
    color: ${theme.accent};
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 3px;
    margin-bottom: 18px;
    text-transform: uppercase;
  }
  .title {
    font-size: ${titleFontSize}px;
    font-weight: 900;
    color: ${theme.text};
    line-height: 1.12;
    letter-spacing: 1px;
    text-shadow: ${theme.lightBg ? '0 2px 8px rgba(0,0,0,0.12)' : '0 4px 18px rgba(0,0,0,0.55)'};
    margin-bottom: 16px;
  }
  .greeting-card {
    background: ${boxBg};
    border: 1px solid rgba(255,255,255,0.22);
    backdrop-filter: blur(8px);
    padding: 16px 32px;
    border-radius: 18px;
    max-width: 620px;
  }
  .greeting-text {
    font-size: 22px;
    font-weight: 600;
    color: ${theme.text};
    line-height: 1.35;
  }
  .footer-hint {
    position: absolute;
    bottom: 44px;
    left: 60px;
    right: 60px;
    height: 44px;
    border-top: 1px dashed ${borderColor};
    opacity: 0.45;
  }
</style>
</head>
<body>
  ${motifSvg}
  <div class="frame">
    <div class="pill">${theme.sub}</div>
    <div class="title">${festival.name}</div>
    <div class="greeting-card">
      <div class="greeting-text">Wishing you &amp; your family joy, peace &amp; prosperity</div>
    </div>
  </div>
  <div class="footer-hint"></div>
</body>
</html>`;
}

// ---------- CHROME CDP RENDERER ----------

async function startChrome() {
  const userDataDir = path.resolve(__dirname, '..', '.chrome_render_profile');
  if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });

  const proc = spawn(CHROME_PATH, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9225',
    `--user-data-dir=${userDataDir}`,
    '--window-size=800,800',
    'about:blank',
  ], { stdio: 'ignore' });

  // Wait for CDP endpoint
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch('http://127.0.0.1:9225/json');
      const pages = await res.json();
      const page = pages.find(p => p.type === 'page') || pages[0];
      if (page && page.webSocketDebuggerUrl) {
        return { proc, wsUrl: page.webSocketDebuggerUrl };
      }
    } catch {}
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('Could not connect to Chrome DevTools');
}

function connectCdp(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let idCounter = 1;
    const pending = new Map();

    ws.onopen = () => {
      resolve({
        send(method, params = {}) {
          const id = idCounter++;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          ws.close();
        },
      });
    };
    ws.onerror = reject;
    ws.onmessage = ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      }
    };
  });
}

// ---------- CLOUDINARY UPLOAD ----------

async function uploadToCloudinary(filePath, publicId) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Missing Cloudinary credentials in .env');
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'digitalpost/festivals';
  const paramsToSign = `folder=${folder}&overwrite=true&public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

  const fileBuffer = fs.readFileSync(filePath);
  const blob = new Blob([fileBuffer], { type: 'image/jpeg' });

  const form = new FormData();
  form.append('file', blob, `${publicId}.jpg`);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('public_id', publicId);
  form.append('overwrite', 'true');
  form.append('signature', signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Cloudinary upload failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return data.secure_url;
}

// ---------- MAIN ----------

async function main() {
  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  let existingManifest = {};
  if (fs.existsSync(MANIFEST_PATH)) {
    try { existingManifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')); } catch {}
  }

  const rawList = Array.isArray(festivalInventory)
    ? festivalInventory
    : festivalInventory.festivals || [];
  const festivals = rawList.map(f => ({
    key: f.festivalKey || f.key,
    name: f.originalEventName || f.name,
    category: f.category || 'Festival',
    rawType: f.originalType || f.category || 'Festival',
  }));
  console.log(`Loaded ${festivals.length} festivals from inventory.`);

  // Build render jobs: 3 variants for featured festivals, 1 for others
  const jobs = [];
  for (const f of festivals) {
    const variants = FEATURED_KEYS.has(f.key) ? [1, 2, 3] : [1];
    for (const v of variants) {
      jobs.push({ festival: f, variant: v, id: `${f.key}_v${v}` });
    }
  }
  console.log(`Total poster artworks to generate: ${jobs.length}`);

  const { proc, wsUrl } = await startChrome();
  const cdp = await connectCdp(wsUrl);
  await cdp.send('Page.enable');
  const { frameTree } = await cdp.send('Page.getFrameTree');
  const frameId = frameTree.frame.id;

  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 800,
    height: 800,
    deviceScaleFactor: 1,
    mobile: false,
  });

  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    const html = buildPosterHtml(job.festival, job.variant);
    await cdp.send('Page.setDocumentContent', { frameId, html });
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
    const outPath = path.join(OUTPUT_DIR, `${job.id}.jpg`);
    fs.writeFileSync(outPath, Buffer.from(data, 'base64'));
  }
  console.log(`Rendered ${jobs.length} JPEG posters locally in ${OUTPUT_DIR}`);

  cdp.close();
  proc.kill();

  // Upload to Cloudinary in batches of 6
  console.log('Uploading posters to Cloudinary...');
  const urlMap = { ...existingManifest };
  const BATCH = 6;
  for (let i = 0; i < jobs.length; i += BATCH) {
    const slice = jobs.slice(i, i + BATCH);
    await Promise.all(
      slice.map(async job => {
        const outPath = path.join(OUTPUT_DIR, `${job.id}.jpg`);
        try {
          const secureUrl = await uploadToCloudinary(outPath, job.id);
          urlMap[job.id] = secureUrl;
        } catch (err) {
          console.error(`Failed upload for ${job.id}:`, err.message);
        }
      })
    );
    if ((i + BATCH) % 24 === 0 || i + BATCH >= jobs.length) {
      console.log(`Uploaded ${Math.min(i + BATCH, jobs.length)}/${jobs.length}`);
    }
  }

  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(urlMap, null, 2), 'utf8');
  console.log(`Saved Cloudinary poster manifest to ${MANIFEST_PATH}`);

  // Update MongoDB templates!
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB. Updating festival templates...');

  const bulkOps = [];

  // 1. Update auto-generated festival templates to use their dedicated festival poster URLs
  for (const f of festivals) {
    const poster1 = urlMap[`${f.key}_v1`];
    if (!poster1) continue;

    for (const lang of ['en', 'hi', 'gu']) {
      const catalogKey = `auto_${f.key}_${lang}_v1`;
      bulkOps.push({
        updateOne: {
          filter: { catalogKey },
          update: {
            $set: {
              backgroundUrl: poster1,
              [`translations.${lang}.backgroundUrl`]: poster1,
              isActive: true,
            },
          },
        },
      });
    }

    // For featured festivals, also upsert variants v2 and v3 (in English) so Dashboard shows 3 rich distinct cards!
    if (FEATURED_KEYS.has(f.key)) {
      for (const v of [2, 3]) {
        const posterUrl = urlMap[`${f.key}_v${v}`];
        if (!posterUrl) continue;
        const catalogKey = `auto_${f.key}_en_v${v}`;
        bulkOps.push({
          updateOne: {
            filter: { catalogKey },
            update: {
              $set: {
                catalogKey,
                festivalKey: f.key,
                title: `${f.name} Design ${v}`,
                category: f.category || 'Festival',
                language: 'en',
                mediaType: 'image',
                backgroundUrl: posterUrl,
                defaultText: '',
                textColor: '#FFFFFF',
                recommendedTextColor: '#FFFFFF',
                defaultFontSize: 28,
                tags: [f.key, f.name.toLowerCase(), 'festival', 'poster'],
                source: 'auto',
                isAutoGenerated: true,
                isActive: true,
              },
            },
            upsert: true,
          },
        });
      }
    }
  }

  // 2. Deactivate any old starter templates whose backgroundUrl points to non-existent /assets/templates/ files
  const allTemplates = await Template.find({ isActive: true }).lean();
  const dataTemplatesDir = path.resolve(__dirname, '..', 'src', 'data', 'templates');
  let deactivatedCount = 0;

  for (const tpl of allTemplates) {
    const url = tpl.backgroundUrl || '';
    if (url.includes('/assets/templates/') || url.includes('/static/templates/')) {
      const fileName = decodeURIComponent(url.split('/').pop() || '');
      const existsLocally = fileName && fs.existsSync(path.join(dataTemplatesDir, fileName));
      if (!existsLocally) {
        bulkOps.push({
          updateOne: {
            filter: { _id: tpl._id },
            update: { $set: { isActive: false } },
          },
        });
        deactivatedCount++;
      }
    }
  }

  if (bulkOps.length > 0) {
    const result = await Template.bulkWrite(bulkOps, { ordered: false });
    console.log('MongoDB bulkWrite complete:', {
      matched: result.matchedCount,
      modified: result.modifiedCount,
      upserted: result.upsertedCount,
      deactivatedBrokenStarterTemplates: deactivatedCount,
    });
  }

  await mongoose.disconnect();
  console.log('All done!');
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
