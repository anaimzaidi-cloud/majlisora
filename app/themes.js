// 30 ready-made wedding themes in 3 categories (Simple · Premium · Timeless).
// Each theme = palette + background motif + font pairing + style (glass / classic).
// Used by the wedding app (THEMES.apply) and the MAJLISORA sales site (previews).
window.THEMES = (function () {
  const CATS = {
    simple: { ms: 'Ringkas', en: 'Simple', desc: { ms: 'Bersih, lapang & moden', en: 'Clean, airy & modern' } },
    premium: { ms: 'Mewah', en: 'Premium', desc: { ms: 'Emas, kaca & suasana malam', en: 'Gold, glass & evening glamour' } },
    timeless: { ms: 'Abadi', en: 'Timeless', desc: { ms: 'Warisan & klasik yang tak lekang', en: 'Heritage & classics that never date' } }
  };

  // Font pairings — display (labels), serif (body), script (couple names)
  const FONTS = {
    classic: { display: "'Cinzel', Georgia, serif", serif: "'Cormorant Garamond', Georgia, serif", script: "'Great Vibes', cursive",
      url: 'family=Cinzel:wght@500;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Great+Vibes' },
    editorial: { display: "'Bodoni Moda', Georgia, serif", serif: "'Cormorant Garamond', Georgia, serif", script: "'Bodoni Moda', Georgia, serif", style: 'italic', scale: 0.66, track: '-0.01em',
      url: 'family=Bodoni+Moda:ital,opsz,wght@0,6..96,500;1,6..96,400&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400' },
    minimal: { display: "'Jost', system-ui, sans-serif", serif: "'Cormorant Garamond', Georgia, serif", script: "'Cormorant Garamond', Georgia, serif", style: 'italic', scale: 0.8,
      url: 'family=Jost:wght@400;500&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400;1,500' },
    romance: { display: "'Marcellus', Georgia, serif", serif: "'Cormorant Garamond', Georgia, serif", script: "'Pinyon Script', cursive", scale: 0.92,
      url: 'family=Marcellus&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Pinyon+Script' },
    calligraphy: { display: "'Cinzel Decorative', Georgia, serif", serif: "'Cormorant Garamond', Georgia, serif", script: "'Alex Brush', cursive",
      url: 'family=Cinzel+Decorative:wght@400;700&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Alex+Brush' },
    parisian: { display: "'Cormorant SC', Georgia, serif", serif: "'Cormorant Garamond', Georgia, serif", script: "'Parisienne', cursive", scale: 0.88,
      url: 'family=Cormorant+SC:wght@500;600&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Parisienne' },
    deco: { display: "'Poiret One', Georgia, sans-serif", serif: "'Cormorant Garamond', Georgia, serif", script: "'Italiana', Georgia, serif", scale: 0.68, track: '0.03em',
      url: 'family=Poiret+One&family=Italiana&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400' }
  };

  const th = (id, cat, ms, en, tagMs, tagEn, mode, motif, font, c) => ({ id, cat, name: { ms, en }, tag: { ms: tagMs, en: tagEn }, mode, motif, font, c });
  const T = [
    // ---------------- SIMPLE ----------------
    th('gading-minimal', 'simple', 'Gading Minimal', 'Ivory Minimal', 'Gading, garis halus & ruang lapang', 'Ivory, fine lines & white space', 'classic', 'dots', 'minimal',
      { jade: '#2B2B2B', jadeDark: '#111111', teal: '#6B6B6B', pink: '#D8CFC4', pinkSoft: '#F1ECE6', rose: '#8A7D70', gold: '#B8A27A', goldLight: '#E2D7C3', cream: '#FAF8F4', paper: '#FFFFFF', ink: '#1A1A1A', maroon: '#2B2B2B', muted: '#6A6A6A' }),
    th('monokrom', 'simple', 'Monokrom', 'Monochrome', 'Hitam & putih, gaya editorial', 'Black & white, editorial', 'classic', 'linen', 'editorial',
      { jade: '#1A1A1A', jadeDark: '#000000', teal: '#555555', pink: '#CFCFCF', pinkSoft: '#EFEFEF', rose: '#333333', gold: '#9E9E9E', goldLight: '#DADADA', cream: '#F7F7F5', paper: '#FFFFFF', ink: '#111111', maroon: '#111111', muted: '#666666' }),
    th('linen-putih', 'simple', 'Linen Putih', 'White Linen', 'Linen, arang & huruf editorial', 'Linen, charcoal & editorial type', 'classic', 'linen', 'editorial',
      { jade: '#3E3A36', jadeDark: '#24211F', teal: '#8A8178', pink: '#D9CFC2', pinkSoft: '#EFE8DE', rose: '#8C6E5A', gold: '#B39A72', goldLight: '#E2D5BE', cream: '#F4EFE7', paper: '#FFFDF9', ink: '#24211F', maroon: '#3E3A36', muted: '#6E665E' }),
    th('oat-karamel', 'simple', 'Oat & Karamel', 'Oat & Caramel', 'Neutral hangat — trend 2026', 'Warm neutrals — the 2026 palette', 'classic', 'botanical', 'minimal',
      { jade: '#8A5A3B', jadeDark: '#5E3B25', teal: '#B98A63', pink: '#E6CFB5', pinkSoft: '#F3E6D6', rose: '#A0643E', gold: '#B98B4E', goldLight: '#E5D0AE', cream: '#F5EDE2', paper: '#FFFAF4', ink: '#2E2018', maroon: '#5E3B25', muted: '#776253' }),
    th('taman-sage', 'simple', 'Taman Sage', 'Sage Garden', 'Daun sage & bunga lembut', 'Sage leaves & soft blooms', 'glass', 'floral', 'romance',
      { jade: '#5F7F63', jadeDark: '#45604A', teal: '#94AE91', pink: '#E8B4A6', pinkSoft: '#F6E1DA', rose: '#C47A68', gold: '#B89B5E', goldLight: '#E3D4B0', cream: '#F6F4EC', paper: '#FFFEF8', ink: '#28302A', maroon: '#5B4636', muted: '#5E625A' }),
    th('biru-kabus', 'simple', 'Biru Kabus', 'Misty Blue', 'Biru berkabus yang tenang', 'Calm, misty dusty blue', 'glass', 'wave', 'minimal',
      { jade: '#5B7A99', jadeDark: '#3E5874', teal: '#8FAAC4', pink: '#E8D3C7', pinkSoft: '#EDF2F7', rose: '#7D6A8C', gold: '#B9A37A', goldLight: '#E4D9C2', cream: '#F2F5F8', paper: '#FFFFFF', ink: '#1F2A36', maroon: '#3E5874', muted: '#5E6B78' }),
    th('blush-rose', 'simple', 'Blush Rose', 'Blush Rose', 'Merah jambu pastel romantik', 'Romantic pastel pink', 'glass', 'petals', 'romance',
      { jade: '#B0607A', jadeDark: '#8A4560', teal: '#D58FA5', pink: '#F2B8C6', pinkSoft: '#FBE3EA', rose: '#C24B72', gold: '#C9A27A', goldLight: '#EED9C4', cream: '#FFF6F7', paper: '#FFFCFC', ink: '#3A1E29', maroon: '#7A2E48', muted: '#6E5560' }),
    th('lilac-lembut', 'simple', 'Lilac Lembut', 'Soft Lilac', 'Ungu lilak & kelopak gugur', 'Lilac & falling petals', 'glass', 'petals', 'minimal',
      { jade: '#8C7AA8', jadeDark: '#66568A', teal: '#B6A8CF', pink: '#E9C7DA', pinkSoft: '#F4EEF8', rose: '#A35F8D', gold: '#C4AD82', goldLight: '#E9DFCB', cream: '#F7F4FA', paper: '#FFFFFF', ink: '#2C2438', maroon: '#5A4A7A', muted: '#6B6378' }),
    th('kenanga-mentega', 'simple', 'Kenanga Mentega', 'Butter Kenanga', 'Kuning mentega yang ceria', 'Cheerful butter yellow', 'classic', 'floral', 'romance',
      { jade: '#A68A2C', jadeDark: '#7A651E', teal: '#C9B260', pink: '#F3DE8A', pinkSoft: '#FBF3D3', rose: '#B5832A', gold: '#C9A24B', goldLight: '#EEDFA8', cream: '#FFF9E8', paper: '#FFFEF8', ink: '#3A2F12', maroon: '#6E5A1A', muted: '#6F6448' }),
    th('pasir-pantai', 'simple', 'Pasir Pantai', 'Seaside Sand', 'Pasir putih & laut biru', 'White sand & sea blue', 'classic', 'wave', 'editorial',
      { jade: '#3F7F8C', jadeDark: '#2B5D67', teal: '#7DB3BD', pink: '#E9CFAE', pinkSoft: '#F4E9DA', rose: '#C07D52', gold: '#C7A26A', goldLight: '#EAD8B9', cream: '#F7F0E5', paper: '#FFFCF7', ink: '#1F3237', maroon: '#2B5D67', muted: '#5F6E70' }),

    // ---------------- PREMIUM ----------------
    th('peranakan-kaca', 'premium', 'Peranakan Kaca', 'Peranakan Glass', 'Jubin Nyonya · kesan kaca moden', 'Nyonya tiles · modern glass', 'glass', 'peranakan', 'classic',
      { jade: '#1F7A6F', jadeDark: '#145A52', teal: '#3FA7A0', pink: '#E7849F', pinkSoft: '#F8D7E0', rose: '#C9466F', gold: '#C9A24B', goldLight: '#E8D49A', cream: '#FBF4E6', paper: '#FFFBF3', ink: '#2A1520', maroon: '#7A1F3D', muted: '#5A4640' }),
    th('malam-purnama', 'premium', 'Malam Purnama', 'Moonlit Night', 'Langit malam & bintang emas', 'Night sky & golden stars', 'glass', 'stars', 'calligraphy',
      { bg: '#121A2E', jade: '#1E2A47', jadeDark: '#0E1528', teal: '#3A4E7A', pink: '#D8BE7E', pinkSoft: '#F1E6C9', rose: '#B8955A', gold: '#D4B26A', goldLight: '#EEDCA8', cream: '#F4EFE4', paper: '#FFFBF2', ink: '#141A2B', maroon: '#1E2A47', muted: '#5C6275' }),
    th('beludu-hitam', 'premium', 'Beludu Hitam', 'Black Velvet', 'Hitam beludu & emas Art Deco', 'Black velvet & Art Deco gold', 'classic', 'deco', 'deco',
      { bg: '#141414', jade: '#1C1C1C', jadeDark: '#000000', teal: '#3A3A3A', pink: '#CDB07A', pinkSoft: '#F2E8D3', rose: '#9C7E45', gold: '#C9A962', goldLight: '#E9D9AE', cream: '#F5F0E6', paper: '#FFFCF5', ink: '#151515', maroon: '#1C1C1C', muted: '#5E5A54' }),
    th('marmar-emas', 'premium', 'Marmar Emas', 'Golden Marble', 'Marmar putih & urat emas', 'White marble & gold veins', 'classic', 'marble', 'editorial',
      { jade: '#6F6A63', jadeDark: '#46423D', teal: '#A39E96', pink: '#E7DCCB', pinkSoft: '#F4EFE7', rose: '#9E8460', gold: '#C2A15E', goldLight: '#E8D7AE', cream: '#F7F5F1', paper: '#FFFFFF', ink: '#2A2724', maroon: '#46423D', muted: '#6E6962' }),
    th('champagne-vellum', 'premium', 'Champagne Vellum', 'Champagne Vellum', 'Lutsinar lembut, mewah senyap', 'Soft translucency, quiet luxury', 'glass', 'linen', 'editorial',
      { jade: '#9C8566', jadeDark: '#6E5C44', teal: '#C4B08F', pink: '#EBDCC6', pinkSoft: '#F6EEE2', rose: '#A98262', gold: '#C8AA74', goldLight: '#EBDDC0', cream: '#F8F3EB', paper: '#FFFDF9', ink: '#2E271E', maroon: '#6E5C44', muted: '#746A5C' }),
    th('zamrud-islamik', 'premium', 'Zamrud Islamik', 'Islamic Emerald', 'Corak geometri & hijau zamrud', 'Geometric stars & emerald', 'glass', 'geometric', 'calligraphy',
      { jade: '#0F6B4F', jadeDark: '#0A4A37', teal: '#2F9C7A', pink: '#E9C46A', pinkSoft: '#F6EBC8', rose: '#B8862B', gold: '#C9A24B', goldLight: '#EAD9A6', cream: '#F7F3E8', paper: '#FFFCF4', ink: '#14231D', maroon: '#0A4A37', muted: '#4F5A52' }),
    th('lampu-kristal', 'premium', 'Lampu Kristal', 'Crystal Night', 'Zamrud gelap & cahaya emas', 'Deep emerald & golden light', 'glass', 'geometric', 'calligraphy',
      { bg: '#0B2A22', jade: '#0F4A3A', jadeDark: '#082E24', teal: '#2F7D66', pink: '#D9B86B', pinkSoft: '#F2E6C4', rose: '#B08A3E', gold: '#D4B060', goldLight: '#EEDBA6', cream: '#F6F1E3', paper: '#FFFBF0', ink: '#10241D', maroon: '#0F4A3A', muted: '#55665E' }),
    th('delima-mahkota', 'premium', 'Delima Mahkota', 'Ruby Crown', 'Delima merah & emas diraja', 'Ruby red & royal gold', 'classic', 'deco', 'classic',
      { bg: '#3A0D18', jade: '#7A1830', jadeDark: '#4E0E1E', teal: '#A8344F', pink: '#D9A85B', pinkSoft: '#F6E5C7', rose: '#B5263F', gold: '#D4AF5F', goldLight: '#EED8A5', cream: '#FBF3E6', paper: '#FFFAF1', ink: '#2A0A12', maroon: '#7A1830', muted: '#6E5056' }),
    th('biru-diraja', 'premium', 'Biru Diraja', 'Royal Navy', 'Biru tua & emas elegan', 'Navy & elegant gold', 'classic', 'arch', 'classic',
      { jade: '#1E3A5F', jadeDark: '#14273F', teal: '#3E6A97', pink: '#C9A24B', pinkSoft: '#E9EEF5', rose: '#8C6A2E', gold: '#C9A24B', goldLight: '#E7D7AE', cream: '#F5F2EA', paper: '#FFFDF8', ink: '#141C2B', maroon: '#14273F', muted: '#535B68' }),
    th('lavender-senja', 'premium', 'Lavender Senja', 'Lavender Dusk', 'Ungu lembut waktu senja', 'Soft violet at dusk', 'glass', 'geometric', 'romance',
      { jade: '#6E5A9E', jadeDark: '#4E3F75', teal: '#9A88C7', pink: '#E7A8C8', pinkSoft: '#F3E6F5', rose: '#B05C8E', gold: '#C9A86B', goldLight: '#EADBB8', cream: '#F8F5FB', paper: '#FFFDFF', ink: '#231B33', maroon: '#4E3F75', muted: '#5F5870' }),

    // ---------------- TIMELESS ----------------
    th('songket-diraja', 'timeless', 'Songket Diraja', 'Royal Songket', 'Merah hati & emas tenunan', 'Deep red & woven gold', 'classic', 'songket', 'classic',
      { jade: '#6B1E2E', jadeDark: '#4A1220', teal: '#9A3B4C', pink: '#D9A441', pinkSoft: '#F5E6C8', rose: '#9E2B3E', gold: '#C9A24B', goldLight: '#EED9A4', cream: '#FBF3E2', paper: '#FFFAF0', ink: '#2B1418', maroon: '#4A1220', muted: '#6E5650' }),
    th('tenun-nila', 'timeless', 'Tenun Nila', 'Indigo Weave', 'Tenunan nila & benang emas', 'Indigo weave & gold thread', 'classic', 'songket', 'calligraphy',
      { jade: '#26386B', jadeDark: '#18244A', teal: '#4D63A0', pink: '#D4B26A', pinkSoft: '#E8ECF6', rose: '#8E6A2E', gold: '#C9A24B', goldLight: '#E9D7A6', cream: '#F4F2EC', paper: '#FFFDF8', ink: '#141B33', maroon: '#18244A', muted: '#555B6E' }),
    th('batik-sutera', 'timeless', 'Batik Sutera', 'Silk Batik', 'Corak kawung warisan Nusantara', 'Heritage kawung batik', 'classic', 'batik', 'classic',
      { jade: '#7A4B2A', jadeDark: '#55321B', teal: '#A9723F', pink: '#D9A86C', pinkSoft: '#F1E1C8', rose: '#8E3B2E', gold: '#C29A55', goldLight: '#E8D3A6', cream: '#F7EEDF', paper: '#FFFAF1', ink: '#2C1A0F', maroon: '#55321B', muted: '#6E5A48' }),
    th('ukiran-kayu', 'timeless', 'Ukiran Kayu', 'Malay Woodcarving', 'Ukiran awan larat rumah Melayu', 'Malay house awan larat carving', 'classic', 'ukiran', 'calligraphy',
      { jade: '#6B4A2E', jadeDark: '#4A311D', teal: '#9A7349', pink: '#D7B98A', pinkSoft: '#F2E7D2', rose: '#8A5A33', gold: '#B8914E', goldLight: '#E5D1A6', cream: '#F6EEDF', paper: '#FFFAF0', ink: '#2A1B0F', maroon: '#4A311D', muted: '#6E5D4A' }),
    th('peranakan-klasik', 'timeless', 'Peranakan Klasik', 'Classic Peranakan', 'Warisan Baba Nyonya', 'Baba Nyonya heritage', 'classic', 'peranakan', 'classic',
      { jade: '#1F7A6F', jadeDark: '#145A52', teal: '#3FA7A0', pink: '#E7849F', pinkSoft: '#F8D7E0', rose: '#C9466F', gold: '#C9A24B', goldLight: '#E8D49A', cream: '#FBF4E6', paper: '#FFFBF3', ink: '#3B1F2B', maroon: '#7A1F3D', muted: '#7B6560' }),
    th('renda-vintaj', 'timeless', 'Renda Vintaj', 'Vintage Lace', 'Renda gading & mawar berdebu', 'Ivory lace & dusty rose', 'classic', 'lace', 'parisian',
      { jade: '#9A6B72', jadeDark: '#73494F', teal: '#C49AA0', pink: '#EBC9C9', pinkSoft: '#F8ECEA', rose: '#A45763', gold: '#C2A27A', goldLight: '#E8D9C2', cream: '#FBF5F0', paper: '#FFFDFB', ink: '#3A2328', maroon: '#73494F', muted: '#76626A' }),
    th('warkah-kasih', 'timeless', 'Warkah Kasih', 'Love Letter', 'Wain klasik & krem', 'Classic wine & cream', 'classic', 'floral', 'parisian',
      { jade: '#6E1F33', jadeDark: '#4B1222', teal: '#9C4558', pink: '#E3B7BE', pinkSoft: '#F6E8E5', rose: '#9E2F48', gold: '#C2A06A', goldLight: '#E9D8BA', cream: '#F8F0E6', paper: '#FFFBF5', ink: '#2E1219', maroon: '#6E1F33', muted: '#75585E' }),
    th('andalusia', 'timeless', 'Andalusia', 'Andalusia', 'Gerbang Moor & jubin quatrefoil', 'Moorish arches & quatrefoil tiles', 'glass', 'moroccan', 'calligraphy',
      { jade: '#1F6E73', jadeDark: '#144B4F', teal: '#3E9AA0', pink: '#E0A27A', pinkSoft: '#F6E3D4', rose: '#B4583A', gold: '#C9A24B', goldLight: '#EAD7A5', cream: '#F8EFE3', paper: '#FFFBF4', ink: '#1E2A2B', maroon: '#8A3A26', muted: '#5F6A68' }),
    th('terakota-rustik', 'timeless', 'Terakota Rustik', 'Rustic Terracotta', 'Tanah liat & suasana desa', 'Clay tones & countryside', 'classic', 'arch', 'parisian',
      { jade: '#A45A3F', jadeDark: '#7A3E2A', teal: '#C98A62', pink: '#E8B98F', pinkSoft: '#F5E3D3', rose: '#9C4A36', gold: '#C29B5A', goldLight: '#E9D3AE', cream: '#FAF1E6', paper: '#FFFAF3', ink: '#2E1A12', maroon: '#6B3424', muted: '#6E5A4E' }),
    th('emas-klasik', 'timeless', 'Emas Klasik', 'Classic Gold', 'Gerbang emas yang anggun', 'Graceful golden arches', 'classic', 'arch', 'classic',
      { jade: '#8C6D2F', jadeDark: '#5E4819', teal: '#B5944F', pink: '#E3C98E', pinkSoft: '#F5ECD6', rose: '#A07A32', gold: '#C9A24B', goldLight: '#EBD9A6', cream: '#FAF4E6', paper: '#FFFCF4', ink: '#2C2312', maroon: '#5E4819', muted: '#6E6450' })
  ];

  // ---------- Background motif tiles (SVG, coloured from the palette) ----------
  function tile(theme) {
    const c = theme.c, bg = c.bg || c.cream;
    const open = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/>`;
    const night = !!c.bg;
    switch (theme.motif) {
      case 'songket':
        return open + `<path d="M50 0 100 50 50 100 0 50Z" fill="none" stroke="${c.gold}" stroke-width="2"/>
          <path d="M50 18 82 50 50 82 18 50Z" fill="none" stroke="${c.jade}" stroke-width="1.5"/>
          <path d="M50 38 62 50 50 62 38 50Z" fill="${c.rose}"/><circle cx="50" cy="50" r="3" fill="${c.goldLight}"/>
          <path d="M0 0 12 12M100 0 88 12M0 100 12 88M100 100 88 88" stroke="${c.gold}" stroke-width="2"/></svg>`;
      case 'geometric': {
        const star = (s) => { let d = ''; for (let i = 0; i < 16; i++) { const r = i % 2 ? s * 0.42 : s; const a = (Math.PI / 8) * i - Math.PI / 2; d += (i ? 'L' : 'M') + (50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1); } return d + 'Z'; };
        return open + `<path d="${star(34)}" fill="none" stroke="${c.gold}" stroke-width="2"/>
          <path d="${star(20)}" fill="${night ? c.gold : c.jade}" fill-opacity="${night ? 0.5 : 0.85}"/><circle cx="50" cy="50" r="5" fill="${c.goldLight}"/>
          <path d="M0 0h18M0 0v18M100 0h-18M100 0v18M0 100h18M0 100v-18M100 100h-18M100 100v-18" stroke="${night ? c.gold : c.teal}" stroke-opacity="${night ? 0.6 : 1}" stroke-width="3"/></svg>`;
      }
      case 'floral':
        return open + `<g fill="${c.teal}" fill-opacity=".8"><ellipse cx="28" cy="30" rx="9" ry="4" transform="rotate(-35 28 30)"/><ellipse cx="38" cy="22" rx="9" ry="4" transform="rotate(25 38 22)"/>
          <ellipse cx="74" cy="76" rx="9" ry="4" transform="rotate(-35 74 76)"/><ellipse cx="84" cy="68" rx="9" ry="4" transform="rotate(25 84 68)"/></g>
          <path d="M22 40Q34 26 46 14M68 86Q80 72 92 60" stroke="${c.jade}" stroke-width="1.4" fill="none"/>
          <g fill="${c.pink}"><circle cx="70" cy="28" r="5"/><circle cx="77" cy="24" r="5"/><circle cx="77" cy="33" r="5"/><circle cx="63" cy="24" r="5"/><circle cx="63" cy="33" r="5"/></g>
          <circle cx="70" cy="28" r="3" fill="${c.gold}"/><circle cx="24" cy="78" r="3" fill="${c.rose}" fill-opacity=".7"/></svg>`;
      case 'dots':
        return open + `<g fill="${c.gold}" fill-opacity=".55"><circle cx="25" cy="25" r="2"/><circle cx="75" cy="75" r="2"/></g>
          <g fill="${c.pink}" fill-opacity=".6"><circle cx="75" cy="25" r="1.3"/><circle cx="25" cy="75" r="1.3"/></g>
          <path d="M45 50h10M50 45v10" stroke="${c.gold}" stroke-opacity=".5" stroke-width="1"/></svg>`;
      case 'arch':
        return open + `<path d="M14 100V48a36 36 0 0 1 72 0v52" fill="none" stroke="${c.gold}" stroke-width="2"/>
          <path d="M26 100V52a24 24 0 0 1 48 0v48" fill="${c.pinkSoft}" stroke="${c.jade}" stroke-width="1.5"/>
          <path d="M50 22l4 6-4 6-4-6z" fill="${c.rose}"/><circle cx="50" cy="60" r="4" fill="${c.gold}"/></svg>`;
      case 'linen':
        return open + `<g stroke="${c.jade}" stroke-opacity=".06" stroke-width="1">${Array.from({ length: 25 }, (_, i) => `<path d="M0 ${i * 4 + 2}h100M${i * 4 + 2} 0v100"/>`).join('')}</g>
          <path d="M44 50h12" stroke="${c.gold}" stroke-opacity=".7" stroke-width="1"/><circle cx="50" cy="50" r="1.6" fill="${c.gold}" fill-opacity=".8"/></svg>`;
      case 'botanical': {
        const sprig = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M0 0C4 -14 2 -28 -2 -40" stroke="${c.jade}" stroke-opacity=".55" stroke-width="1.2" fill="none"/>
          ${[[-6, -8], [5, -14], [-6, -22], [4, -29], [-3, -37]].map(([dx, dy], i) => `<circle cx="${dx}" cy="${dy}" r="${5 - i * 0.5}" fill="${c.teal}" fill-opacity=".45"/>`).join('')}</g>`;
        return open + sprig(28, 62, -18) + sprig(76, 98, 22) + `<circle cx="78" cy="30" r="2" fill="${c.gold}" fill-opacity=".6"/><circle cx="18" cy="90" r="1.5" fill="${c.rose}" fill-opacity=".5"/></svg>`;
      }
      case 'wave':
        return open + `<g fill="none" stroke-width="1.6">${[20, 50, 80].map((y, i) => `<path d="M-10 ${y}c12.5 -8 25 -8 37.5 0s25 8 37.5 0 25 -8 37.5 0" stroke="${i === 1 ? c.gold : c.teal}" stroke-opacity="${i === 1 ? 0.7 : 0.5}"/>`).join('')}</g>
          <circle cx="78" cy="35" r="1.6" fill="${c.gold}" fill-opacity=".7"/><circle cx="22" cy="65" r="1.2" fill="${c.rose}" fill-opacity=".5"/></svg>`;
      case 'petals':
        return open + [[20, 22, 30, c.pink], [68, 18, -20, c.rose], [44, 54, 60, c.pink], [82, 66, 10, c.pinkSoft], [16, 80, -40, c.rose], [60, 88, 25, c.pink]]
          .map(([x, y, r, col]) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 -7C5 -4 5 4 0 7C-5 4 -5 -4 0 -7Z" fill="${col}" fill-opacity=".55"/>`).join('') + '</svg>';
      case 'stars': {
        const pts = [[12, 14, 1.2], [38, 8, .8], [64, 20, 1.4], [88, 10, .9], [20, 44, .8], [52, 40, 1.1], [80, 52, .7], [10, 70, 1.3], [36, 82, .9], [60, 66, .8], [90, 86, 1.2], [70, 94, .7]];
        return open + pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c.goldLight}" fill-opacity=".85"/>`).join('') +
          `<path d="M28 58l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="${c.gold}"/>
          <circle cx="76" cy="30" r="9" fill="${c.gold}" fill-opacity=".9"/><circle cx="80" cy="27" r="8.5" fill="${bg}"/></svg>`;
      }
      case 'deco': {
        const fan = (cx, cy) => [46, 34, 22].map((r) => `<path d="M${cx - r} ${cy}a${r} ${r} 0 0 1 ${2 * r} 0" fill="none" stroke="${c.gold}" stroke-width="1.4"/>`).join('') +
          [-60, -30, 0, 30, 60].map((a) => { const t = (a - 90) * Math.PI / 180; return `<path d="M${cx} ${cy}L${(cx + 46 * Math.cos(t)).toFixed(1)} ${(cy + 46 * Math.sin(t)).toFixed(1)}" stroke="${c.gold}" stroke-opacity=".55" stroke-width="1"/>`; }).join('');
        return open + fan(50, 50) + fan(0, 100) + fan(100, 100) + `<circle cx="50" cy="50" r="3" fill="${c.goldLight}"/></svg>`;
      }
      case 'lace': {
        const sc = (y, flip) => [0, 25, 50, 75].map((x) => `<path d="M${x} ${y}a12.5 12.5 0 0 ${flip ? 0 : 1} 25 0" fill="none" stroke="${c.gold}" stroke-width="1.2"/><circle cx="${x + 12.5}" cy="${flip ? y + 6 : y - 6}" r="1.4" fill="${c.rose}" fill-opacity=".6"/>`).join('');
        return open + sc(100, false) + sc(0, true) +
          `<circle cx="50" cy="50" r="13" fill="none" stroke="${c.rose}" stroke-width="1" stroke-dasharray="2 2.5"/>
          ${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<circle cx="${(50 + 8 * Math.cos(a)).toFixed(1)}" cy="${(50 + 8 * Math.sin(a)).toFixed(1)}" r="3" fill="${c.pinkSoft}" stroke="${c.rose}" stroke-width=".8"/>`; }).join('')}
          <circle cx="50" cy="50" r="3" fill="${c.gold}"/></svg>`;
      }
      case 'batik': {
        const kawung = (x, y) => [0, 90, 180, 270].map((r) => `<ellipse transform="translate(${x} ${y}) rotate(${r})" cx="0" cy="-13" rx="8" ry="12" fill="${c.pink}" fill-opacity=".55" stroke="${c.jade}" stroke-width="1.4"/>`).join('') + `<circle cx="${x}" cy="${y}" r="2.6" fill="${c.jade}"/>`;
        return open + kawung(50, 50) + kawung(0, 0) + kawung(100, 0) + kawung(0, 100) + kawung(100, 100) +
          `<g fill="${c.gold}">${[[50, 9], [50, 91], [9, 50], [91, 50]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8"/>`).join('')}</g></svg>`;
      }
      case 'ukiran':
        return open + `<g fill="none" stroke="${c.jade}" stroke-width="2.2" stroke-linecap="round">
          <path d="M50 88C50 66 30 60 26 46C22 32 36 22 46 30C54 36 48 48 40 44"/><path d="M50 88C50 66 70 60 74 46C78 32 64 22 54 30C46 36 52 48 60 44"/></g>
          <g fill="${c.gold}"><ellipse cx="22" cy="62" rx="7" ry="3" transform="rotate(-40 22 62)"/><ellipse cx="78" cy="62" rx="7" ry="3" transform="rotate(40 78 62)"/>
          <ellipse cx="50" cy="16" rx="4" ry="8"/></g><circle cx="50" cy="94" r="3" fill="${c.rose}"/>
          <path d="M0 2h100M0 98h100" stroke="${c.gold}" stroke-opacity=".5" stroke-width="1"/></svg>`;
      case 'moroccan': {
        const quat = (x, y) => [[-11, 0], [11, 0], [0, -11], [0, 11]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="12" fill="${c.pinkSoft}" stroke="${c.jade}" stroke-width="1.5"/>`).join('') +
          `<circle cx="${x}" cy="${y}" r="12" fill="${c.pinkSoft}"/><path d="M${x} ${y - 6}l6 6-6 6-6-6z" fill="${c.gold}"/>`;
        return open + quat(50, 50) + quat(0, 0) + quat(100, 0) + quat(0, 100) + quat(100, 100) + '</svg>';
      }
      case 'marble':
        return open + `<g fill="none" stroke-linecap="round">
          <path d="M-5 22C18 18 30 36 52 30S86 10 105 18" stroke="${c.teal}" stroke-opacity=".35" stroke-width="1.2"/>
          <path d="M-5 64C14 58 26 74 48 70S80 52 105 60" stroke="${c.gold}" stroke-opacity=".7" stroke-width="1"/>
          <path d="M30 100C34 88 46 84 44 70M70 0C66 12 58 18 62 30" stroke="${c.teal}" stroke-opacity=".25" stroke-width=".8"/>
          <path d="M-5 86C20 82 40 92 70 86S98 80 105 82" stroke="${c.teal}" stroke-opacity=".2" stroke-width=".8"/></g></svg>`;
      default: // peranakan
        return open + `${[[0, 0], [100, 0], [0, 100], [100, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17" fill="${c.pink}"/><circle cx="${x}" cy="${y}" r="11" fill="${bg}"/><circle cx="${x}" cy="${y}" r="6" fill="${c.rose}"/>`).join('')}
          <path d="M50 4 96 50 50 96 4 50Z" fill="none" stroke="${c.jade}" stroke-width="2.5"/>
          <path d="M50 11 89 50 50 89 11 50Z" fill="none" stroke="${c.gold}" stroke-width="1.2"/>
          <g transform="translate(50 50)">
            <g fill="${c.teal}">${[45, 135, 225, 315].map((r) => `<path transform="rotate(${r})" d="M0 -8C6 -14 6 -22 0 -28C-6 -22 -6 -14 0 -8Z"/>`).join('')}</g>
            <g fill="${c.pink}" stroke="${c.rose}">${[0, 90, 180, 270].map((r) => `<path transform="rotate(${r})" d="M0 -6C9 -14 9 -28 0 -36C-9 -28 -9 -14 0 -6Z"/>`).join('')}</g>
            <circle r="9" fill="${c.gold}"/><circle r="4" fill="${c.maroon}"/>
          </g></svg>`;
    }
  }
  const tileUrl = (theme) => `url("data:image/svg+xml;utf8,${encodeURIComponent(tile(theme))}")`;

  const get = (id) => T.find((t) => t.id === id) || T.find((t) => t.id === 'peranakan-kaca');
  const fontOf = (theme) => FONTS[theme.font] || FONTS.classic;
  const label = (obj, lang) => (obj && typeof obj === 'object' ? obj[lang] || obj.ms || obj.en : obj || '');

  // Load a font pairing from Google Fonts once
  function loadFont(theme) {
    const f = fontOf(theme), id = 'wp-font-' + (theme.font || 'classic');
    if (document.getElementById(id)) return;
    const l = document.createElement('link');
    l.id = id; l.rel = 'stylesheet';
    l.href = `https://fonts.googleapis.com/css2?${f.url}&display=swap`;
    document.head.appendChild(l);
  }

  // CSS variables for an element (document root for the app, a preview card on the sales site)
  function vars(theme) {
    const c = theme.c, f = fontOf(theme);
    return {
      '--jade': c.jade, '--jade-dark': c.jadeDark, '--teal': c.teal, '--pink': c.pink, '--pink-soft': c.pinkSoft, '--rose': c.rose,
      '--gold': c.gold, '--gold-light': c.goldLight, '--cream': c.cream, '--paper': c.paper, '--ink': c.ink, '--maroon': c.maroon,
      '--muted': c.muted, '--tile': tileUrl(theme),
      '--display': f.display, '--serif': f.serif, '--script': f.script,
      '--script-style': f.style || 'normal', '--script-scale': String(f.scale || 1), '--script-track': f.track || '0'
    };
  }
  function apply(id, el = document.documentElement) {
    const theme = get(id);
    loadFont(theme);
    Object.entries(vars(theme)).forEach(([k, v]) => el.style.setProperty(k, v));
    if (el === document.documentElement) {
      el.classList.remove('theme-glass', 'theme-classic');
      el.classList.add('theme-' + theme.mode);
      el.classList.toggle('theme-night', !!theme.c.bg);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = theme.c.bg || theme.c.jade;
    }
    return theme;
  }
  // All font pairings in one stylesheet (for galleries showing every theme)
  const allFontsUrl = () => 'https://fonts.googleapis.com/css2?' + [...new Set(Object.values(FONTS).flatMap((f) => f.url.split('&')))].join('&') + '&display=swap';

  return { list: T, CATS, FONTS, get, apply, vars, tileUrl, label, loadFont, allFontsUrl };
})();
