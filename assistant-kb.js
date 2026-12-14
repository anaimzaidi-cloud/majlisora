// Knowledge base for "Ora", the MAJLISORA help assistant. Edit answers here — no code changes needed.
//   id   unique · q {ms,en} the question as shown on chips · k keywords (BM + EN, space separated; "phrase_with_underscores" = phrase)
//   a    {ms,en} answer (simple HTML allowed) · go  buttons: [{ ms, en, to }]  to = '#section' | 'quiz' | 'wa' | 'page.html' | 'ask:<id>'
//   rel  related question ids shown after the answer
// Placeholders filled from platform-config.js: {price:<plan>} {promo:<plan>} {addon} {studio} {pct} {slots}
window.ORA_KB = [
  { id: 'what', q: { ms: 'Apa itu MAJLISORA?', en: 'What is MAJLISORA?' },
    k: 'apa itu majlisora what is about tentang sistem system platform servis service',
    a: { ms: 'MAJLISORA ialah <b>satu sistem untuk seluruh majlis kahwin</b> — jemputan digital, RSVP ikut slot masa, pas WhatsApp, daftar masuk & tempat duduk, album gambar tetamu, skrin dewan hingga kawalan muzik. Semuanya bersambung dalam satu dashboard, jadi anda tidak perlu banyak vendor berasingan.',
      en: 'MAJLISORA is <b>one system for your whole wedding day</b> — digital invitation, RSVP by arrival slot, WhatsApp pass, check-in & seating, guest photo album, hall screen and even music control. Everything is connected in one dashboard, so you don\'t need lots of separate vendors.' },
    go: [{ ms: 'Banding pakej', en: 'Compare plans', to: '#sistem' }], rel: ['plans', 'save', 'choose'] },

  { id: 'plans', q: { ms: 'Apa beza setiap pakej?', en: 'What\'s the difference between plans?' },
    k: 'beza pakej perbezaan banding compare plans difference package pakej kenangan majlis pro prestige termasuk include features ciri',
    a: { ms: '<b>Kenangan</b> {price:kenangan} — album gambar tetamu & skrin dewan sahaja.<br><b>Majlis</b> {price:majlis} — jemputan, RSVP ikut slot, pas & peringatan WhatsApp, menu, aturcara + album.<br><b>Majlis Pro</b> {price:pro} — tambah Aplikasi Usher, Dashboard Live, kawalan muzik & domain sendiri.<br><b>Majlis Prestige</b> {price:prestige} — tambah daftar masuk QR dengan iPad & tempat duduk automatik, amaran VIP & laporan ketibaan. Semua pakej disetup sendiri dalam beberapa minit, dengan panduan langkah demi langkah.',
      en: '<b>Kenangan</b> {price:kenangan} — guest photo album & hall screen only.<br><b>Majlis</b> {price:majlis} — invitation, RSVP by slot, WhatsApp pass & reminders, menu, programme + album.<br><b>Majlis Pro</b> {price:pro} — adds the Usher App, Live Dashboard, music control & your own domain.<br><b>Majlis Prestige</b> {price:prestige} — adds iPad QR check-in with automatic seating, VIP alerts and an arrival report. Every plan is set up by you in minutes, with a step-by-step guide.' },
    go: [{ ms: 'Bantu saya pilih', en: 'Help me choose', to: 'quiz' }, { ms: 'Lihat harga', en: 'See pricing', to: '#harga' }], rel: ['perintis', 'choose', 'prestige'] },

  { id: 'price', q: { ms: 'Berapa harga?', en: 'How much does it cost?' },
    k: 'harga berapa kos price cost how_much mahal murah rm ringgit bayar_berapa yuran fee bulanan monthly',
    a: { ms: 'Bayar <b>sekali</b> untuk seluruh majlis, tiada yuran bulanan:<br>Kenangan {price:kenangan} · Majlis {price:majlis} · Majlis Pro {price:pro} · Majlis Prestige {price:prestige}.<br>Domain sendiri untuk pakej Majlis: tambahan {addon}.',
      en: 'Pay <b>once</b> for the whole wedding, no monthly fees:<br>Kenangan {price:kenangan} · Majlis {price:majlis} · Majlis Pro {price:pro} · Majlis Prestige {price:prestige}.<br>Own domain for the Majlis plan: {addon} add-on.' },
    go: [{ ms: 'Lihat pakej', en: 'See the plans', to: '#harga' }], rel: ['perintis', 'save', 'pay'] },

  { id: 'perintis', q: { ms: 'Apa itu Pasangan Perintis?', en: 'What is the Founding Couples offer?' },
    k: 'perintis pasangan_perintis founding promo diskaun discount offer tawaran potongan murah 40 sale early',
    a: { ms: 'Tawaran pelancaran: <b>{pct}% diskaun untuk {slots} pasangan pertama</b>. Harga terus dikira semasa bayaran — contohnya Majlis {promo:majlis}, Majlis Pro {promo:pro}, Prestige {promo:prestige}. Bilangan tempat yang tinggal dipaparkan di bahagian Harga.',
      en: 'Launch offer: <b>{pct}% off for the first {slots} couples</b>. The price is applied automatically at checkout — e.g. Majlis {promo:majlis}, Majlis Pro {promo:pro}, Prestige {promo:prestige}. Places left are shown in the Pricing section.' },
    go: [{ ms: 'Tempah harga perintis', en: 'Book the founding price', to: '#harga' }], rel: ['choose', 'pay', 'refund'] },

  { id: 'choose', q: { ms: 'Pakej mana sesuai untuk saya?', en: 'Which plan suits me?' },
    k: 'pakej mana sesuai pilih cadang recommend which plan suits best choose suitable saya me',
    a: { ms: 'Jawab 4 soalan ringkas dan saya cadangkan pakej yang paling sesuai berserta sebabnya.', en: 'Answer 4 quick questions and I\'ll recommend the best plan, with the reasons.' },
    go: [{ ms: 'Mula 4 soalan', en: 'Start the 4 questions', to: 'quiz' }], rel: ['plans', 'price'] },

  { id: 'save', q: { ms: 'Berapa saya boleh jimat?', en: 'How much can I save?' },
    k: 'jimat save saving murah vendor banding compare kos cost berbaloi worth bajet budget',
    a: { ms: 'Jika diurus berasingan (kad bercetak, RSVP, slideshow dewan, kaunter pendaftaran, muzik), kos biasa sekitar <b>RM1,450 – 3,150</b> untuk ±300 tetamu. MAJLISORA menggabungkan semuanya dari {price:majlis}. (Anggaran pasaran; ia tidak menggantikan jurugambar, katering atau DJ profesional.)',
      en: 'Handled separately (printed cards, RSVP, hall slideshow, registration desk, music), the usual cost is around <b>RM1,450 – 3,150</b> for ±300 guests. MAJLISORA combines it all from {price:majlis}. (Market estimates; it doesn\'t replace a photographer, caterer or professional DJ.)' },
    go: [{ ms: 'Lihat perbandingan', en: 'See the comparison', to: '#jimat' }], rel: ['plans', 'perintis'] },

  { id: 'pay', q: { ms: 'Bagaimana cara bayar?', en: 'How do I pay?' },
    k: 'bayar cara_bayar kaedah method methods pay payment payments fpx kad card debit kredit credit duitnow online banking billplz selamat secure transfer',
    a: { ms: 'Pilih pakej → isi nama, emel & telefon → anda dibawa ke halaman <b>Billplz</b> yang selamat. Boleh bayar dengan <b>FPX (semua bank utama), kad debit/kredit atau DuitNow</b>. Tiada yuran transaksi tambahan. Kami tidak menyimpan butiran kad atau bank anda.',
      en: 'Choose a plan → enter your name, email & phone → you\'re taken to <b>Billplz</b>\'s secure page. Pay by <b>FPX (all major banks), debit/credit card or DuitNow</b>. No extra transaction fee. We never store your card or bank details.' },
    go: [{ ms: 'Ke halaman bayaran', en: 'Go to checkout', to: 'checkout.html' }], rel: ['afterpay', 'refund'] },

  { id: 'instalment', q: { ms: 'Boleh bayar ansuran?', en: 'Can I pay in instalments?' },
    k: 'ansuran instalment installment installments bnpl atome split bayar_ansuran pay_later deposit cengkerap separuh half',
    a: { ms: 'Buat masa ini bayaran dibuat <b>sekali sahaja</b> (penuh) — tiada ansuran atau deposit. Harga sudah rendah kerana satu bayaran merangkumi seluruh majlis, dan Pasangan Perintis dapat {pct}% diskaun.',
      en: 'For now, payment is made <b>once, in full</b> — no instalments or deposits. Prices are already low because one payment covers the whole wedding, and Founding Couples get {pct}% off.' },
    rel: ['pay', 'perintis', 'refund'] },

  { id: 'afterpay', q: { ms: 'Apa berlaku selepas bayar?', en: 'What happens after I pay?' },
    k: 'selepas bayar after payment lepas_bayar seterusnya next setup pautan link emel email langkah step',
    a: { ms: 'Anda kembali ke halaman terima kasih dan menerima <b>emel dengan pautan setup</b>. Buka pautan itu, isi nama pasangan, tarikh, tempat & pilih tema — jemputan siap dalam ±10 minit. Selepas itu anda terima emel “majlis anda sudah live” dengan semua pautan (jemputan, dashboard, album, dll.).',
      en: 'You return to the thank-you page and receive an <b>email with your setup link</b>. Open it, enter the couple\'s names, date, venue & theme — your invitation is ready in about 10 minutes. You then get a “your wedding is live” email with all your links (invitation, dashboard, album, etc.).' },
    rel: ['noemail', 'edit', 'dashboard'] },

  { id: 'noemail', q: { ms: 'Saya tak terima emel', en: 'I didn\'t receive the email' },
    k: 'tak_terima tidak_terima tak_dapat tidak_dapat belum_dapat belum_terima tak_sampai not_received did_not didnt_receive emel email tiada received spam junk promotions pautan_setup hilang lost resend hantar_semula',
    a: { ms: 'Semak folder <b>Spam / Promotions</b> dahulu dan pastikan emel ditaip betul. Jika masih tiada dalam 15 minit, hubungi kami di WhatsApp dengan <b>no. pesanan</b> (bermula “OR…”, tertera di halaman terima kasih) — kami hantar semula pautan anda.',
      en: 'Check your <b>Spam / Promotions</b> folder first and make sure the email was typed correctly. If it\'s still missing after 15 minutes, WhatsApp us your <b>order number</b> (starts with “OR…”, shown on the thank-you page) — we\'ll resend your link.' },
    go: [{ ms: 'WhatsApp kami', en: 'WhatsApp us', to: 'wa' }], rel: ['afterpay', 'human'] },

  { id: 'setup', q: { ms: 'Berapa lama untuk siap?', en: 'How long does it take to set up?' },
    k: 'berapa_lama lama siap masa setup how_long ready cepat fast minit minutes designer',
    a: { ms: 'Sekitar <b>10 minit</b>. Tiada menunggu designer — pilih tema, isi maklumat dan jemputan terus live. Anda boleh kemas kini bila-bila masa selepas itu.', en: 'About <b>10 minutes</b>. No waiting for a designer — pick a theme, fill in your details and the invitation is live straight away. You can update it any time after.' },
    rel: ['edit', 'themes', 'afterpay'] },

  { id: 'edit', q: { ms: 'Boleh ubah maklumat selepas setup?', en: 'Can I change details after setup?' },
    k: 'ubah tukar edit change kemas_kini update salah wrong tarikh date tempat venue nama name selepas after betulkan correct',
    a: { ms: 'Boleh. <b>Log masuk</b> di majlisora.com/account → <b>Edit maklumat</b> untuk tukar tarikh, tempat, slot masa atau tema. (Nama pengantin dikunci selepas tetamu mula RSVP; tarikh boleh dianjak sehingga 12 bulan — satu pakej untuk satu majlis.) Aturcara, menu, pelan dewan & kisah cinta pula diubah dari <b>Dashboard → Content</b>. Perubahan terus dilihat tetamu.',
      en: 'Yes. <b>Sign in</b> at majlisora.com/account → <b>Edit details</b> to change the date, venue, time slots or theme. (The couple’s names lock once guests start replying; the date can move up to 12 months — one plan covers one wedding.) The programme, menu, floor plan & love story are edited in <b>Dashboard → Content</b>. Guests see changes immediately.' },
    rel: ['themes', 'postpone', 'dashboard'] },

  { id: 'themes', q: { ms: 'Ada berapa tema?', en: 'How many themes are there?' },
    k: 'tema theme design reka warna colour color gaya style template corak pattern tukar_tema',
    a: { ms: '<b>30 tema</b> dalam 3 gaya — Ringkas, Mewah & Abadi (termasuk songket, batik, peranakan, marmar emas…). Boleh tukar tema bila-bila masa tanpa kos.', en: '<b>30 themes</b> in 3 styles — Simple, Premium & Timeless (including songket, batik, peranakan, gold marble…). Switch themes any time at no cost.' },
    go: [{ ms: 'Lihat tema', en: 'See the themes', to: '#tema' }], rel: ['edit', 'link'] },

  { id: 'link', q: { ms: 'Pautan jemputan macam mana?', en: 'What does my wedding link look like?' },
    k: 'pautan link url alamat address subdomain nama_pautan short pendek kongsi share',
    a: { ms: 'Anda pilih nama pautan sendiri semasa setup, contohnya <b>majlisora.com/aiman-sofea</b>. Pakej Majlis ke atas juga dapat subdomain <b>aiman-sofea.majlisora.com</b>. Kongsi pautan itu di WhatsApp — tetamu terus buka, tiada aplikasi.',
      en: 'You choose your own link name during setup, e.g. <b>majlisora.com/aiman-sofea</b>. Majlis and above also get the subdomain <b>aiman-sofea.majlisora.com</b>. Share it on WhatsApp — guests open it directly, no app.' },
    rel: ['domain', 'noapp'] },

  { id: 'domain', q: { ms: 'Boleh guna domain sendiri?', en: 'Can I use my own domain?' },
    k: 'domain sendiri own custom .com dotcom laman_web website nama_domain',
    a: { ms: 'Boleh, contohnya <b>aimansofea.com</b>. <b>Termasuk</b> dalam Majlis Pro & Prestige (tahun pertama), atau tambahan {addon} untuk pakej Majlis.<br>1) Pilih semasa bayar · 2) Taip domain semasa setup — kami daftar untuk anda, atau sambungkan domain anda sendiri · 3) Live dalam 1–2 hari bekerja; kami emel anda. Pautan biasa berfungsi sementara itu.',
      en: 'Yes, e.g. <b>aimansofea.com</b>. It\'s <b>included</b> in Majlis Pro & Prestige (first year), or a {addon} add-on for the Majlis plan.<br>1) Choose it at checkout · 2) Type the domain during setup — we register it for you, or connect one you already own · 3) Live within 1–2 working days; we email you. Your normal link works in the meantime.' },
    rel: ['link', 'plans'] },

  { id: 'rsvp', q: { ms: 'Bagaimana RSVP ikut slot berfungsi?', en: 'How does RSVP by time slot work?' },
    k: 'rsvp slot masa time sesi session kapasiti capacity sesak crowd hadir attend katering catering jumlah count',
    a: { ms: 'Tetamu pilih <b>masa ketibaan</b> (contoh 12:00–1:00). Anda tetapkan had kapasiti setiap slot supaya dewan tidak penuh serentak, dan nampak jumlah tetamu setiap slot secara langsung — tempahan katering jadi lebih tepat.',
      en: 'Guests choose an <b>arrival time</b> (e.g. 12:00–1:00). You set a capacity per slot so the hall never fills all at once, and see guest numbers per slot live — so catering orders are more accurate.' },
    rel: ['whatsapp', 'guests'] },

  { id: 'guests', q: { ms: 'Ada had bilangan tetamu?', en: 'Is there a guest limit?' },
    k: 'had limit bilangan tetamu guests berapa_ramai how_many maksimum maximum 1000 2000 ramai many besar big',
    a: { ms: '<b>Tiada had</b> bilangan tetamu dalam mana-mana pakej. Untuk majlis besar (800+), Majlis Pro atau Prestige disyorkan supaya pintu masuk kekal lancar.', en: 'There is <b>no guest limit</b> on any plan. For big weddings (800+), Majlis Pro or Prestige is recommended to keep the entrance smooth.' },
    rel: ['checkin', 'choose'] },

  { id: 'whatsapp', q: { ms: 'Apa itu pas & peringatan WhatsApp?', en: 'What are the WhatsApp pass & reminders?' },
    k: 'whatsapp wasap wa pas pass peringatan reminder ingatkan remind waze maps lokasi location sahkan confirm',
    a: { ms: 'Sebaik RSVP, tetamu terima <b>pas majlis</b> (tarikh, slot, Waze & Google Maps). 3 hari sebelum majlis mereka terima peringatan dan boleh sahkan <b>Hadir / Tidak Hadir</b> dengan sekali tekan. Termasuk dalam pakej Majlis ke atas.',
      en: 'Right after RSVP, guests get a <b>reception pass</b> (date, slot, Waze & Google Maps). 3 days before, they get a reminder and confirm <b>Attending / Not attending</b> in one tap. Included from the Majlis plan up.' },
    rel: ['rsvp', 'noapp'] },

  { id: 'noapp', q: { ms: 'Tetamu perlu muat turun aplikasi?', en: 'Do guests need to install an app?' },
    k: 'aplikasi app muat_turun download install pasang tetamu guests warga_emas elderly mudah easy telefon phone',
    a: { ms: '<b>Tidak.</b> Tetamu cuma tekan pautan atau imbas QR — berfungsi di mana-mana telefon, sesuai untuk semua peringkat umur.', en: '<b>No.</b> Guests just tap a link or scan a QR — it works on any phone and suits every age.' },
    rel: ['link', 'album'] },

  { id: 'checkin', q: { ms: 'Bagaimana daftar masuk QR & meja automatik?', en: 'How do QR check-in & automatic seating work?' },
    k: 'daftar_masuk check_in checkin qr imbas scan meja table tempat_duduk seat seating automatik automatic pintu entrance ipad kaunter counter table_number nombor_meja no_meja number',
    a: { ms: 'Dalam <b>Majlis Prestige</b>, setiap tetamu dapat pas dengan kod QR. Di pintu masuk, usher imbas dengan iPad dan sistem terus pilih meja: VIP & keluarga ke meja yang anda pin atau zon mereka, seisi keluarga duduk semeja, meja diisi dengan kemas. Nombor meja dipaparkan besar di iPad dan pada telefon tetamu.',
      en: 'With <b>Majlis Prestige</b>, every guest gets a pass with a QR code. At the entrance, the usher scans it with an iPad and the system picks the table at once: VIPs & family go to the tables you pinned or their zone, each party sits together, tables fill neatly. The table number shows large on the iPad and on the guest\'s phone.' },
    go: [{ ms: 'Tentang Prestige', en: 'About Prestige', to: 'ask:prestige' }], rel: ['seating', 'device', 'internet'] },

  { id: 'seating', q: { ms: 'Boleh tetapkan meja VIP & keluarga?', en: 'Can I set VIP & family tables?' },
    k: 'vip meja table pin keluarga family pelan_meja table_plan susun arrange zon zone kehormat honour',
    a: { ms: 'Boleh. Di <b>Dashboard → Seating</b>, jana pelan meja (bilangan meja, kerusi, meja VIP & keluarga), tandakan tetamu VIP dan <b>pin</b> mereka ke meja tertentu. Tetamu lain diberi meja secara automatik semasa diimbas. Anda juga terima amaran bila VIP tiba.',
      en: 'Yes. In <b>Dashboard → Seating</b>, generate a table plan (tables, seats, VIP & family tables), mark VIP guests and <b>pin</b> them to specific tables. Everyone else is seated automatically when scanned. You\'re also alerted when a VIP arrives.' },
    rel: ['checkin', 'prestige'] },

  { id: 'device', q: { ms: 'Peranti apa yang diperlukan?', en: 'What devices do I need?' },
    k: 'peranti device ipad tablet telefon phone android iphone laptop komputer computer tv skrin screen perlu need kamera camera pengimbas scanner',
    a: { ms: '<b>Usher & daftar masuk:</b> mana-mana tablet atau telefon dengan kamera (Safari / Chrome); pengimbas QR USB/Bluetooth juga boleh.<br><b>Skrin dewan:</b> laptop atau smart TV dengan pelayar web, disambung ke projektor/TV.<br><b>Muzik:</b> laptop (Chrome/Edge) disambung ke sistem bunyi, dikawal dari iPad.',
      en: '<b>Ushers & check-in:</b> any tablet or phone with a camera (Safari / Chrome); a USB/Bluetooth QR scanner also works.<br><b>Hall screen:</b> a laptop or smart TV with a web browser, connected to the projector/TV.<br><b>Music:</b> a laptop (Chrome/Edge) connected to the sound system, controlled from an iPad.' },
    rel: ['internet', 'screen', 'music'] },

  { id: 'internet', q: { ms: 'Bagaimana jika internet di dewan lemah?', en: 'What if the venue internet is weak?' },
    k: 'internet wifi wi-fi talian signal lemah weak offline tiada_internet no_internet putus down dewan venue 4g data router',
    a: { ms: 'Aplikasi Usher menyimpan kiraan cenderahati dalam peranti dan menghantarnya bila talian kembali — <b>tiada rekod hilang</b>. Tetamu juga boleh dicari dengan nama. Untuk daftar masuk & muzik, kami syorkan data mudah alih atau router 4G kecil sebagai sandaran.',
      en: 'The Usher App keeps door-gift counts on the device and sends them when the signal returns — <b>nothing is lost</b>. Guests can also be found by name. For check-in & music we recommend mobile data or a small 4G router as backup.' },
    rel: ['usher', 'device'] },

  { id: 'usher', q: { ms: 'Bagaimana usher guna aplikasi?', en: 'How do ushers use the app?' },
    k: 'usher petugas staff aplikasi_usher usher_app kod code pair daftar_peranti register device cenderahati door_gift kaunter',
    a: { ms: 'Di <b>Dashboard → Settings → Usher devices</b>, jana kod 6 digit. Usher buka Aplikasi Usher di telefon/tablet dan masukkan kod — siap. Mereka boleh kira cenderahati, cari tetamu, luluskan foto untuk skrin dan ambil alih muzik. Peranti boleh dibatalkan bila-bila masa.',
      en: 'In <b>Dashboard → Settings → Usher devices</b>, create a 6-digit code. Ushers open the Usher App on their phone/tablet and enter it — done. They can count door gifts, find guests, approve photos for the screen and take over the music. Devices can be revoked any time.' },
    rel: ['internet', 'music', 'checkin'] },

  { id: 'album', q: { ms: 'Bagaimana album gambar tetamu berfungsi?', en: 'How does the guest photo album work?' },
    k: 'album gambar foto photo video kongsi share upload muat_naik qr_meja table_qr kenangan memories tetamu_ambil',
    a: { ms: 'Letak <b>kad QR di setiap meja</b> (boleh cetak dari dashboard). Tetamu imbas dan kongsi sehingga <b>5 gambar & 1 video</b> setiap seorang beserta ucapan. Anda (atau usher) luluskan dahulu sebelum dipaparkan di skrin dewan. Semua tersimpan untuk anda.',
      en: 'Place a <b>QR card on every table</b> (printable from the dashboard). Guests scan and share up to <b>5 photos & 1 video</b> each, with a wish. You (or an usher) approve them before they appear on the hall screen. Everything is kept for you.' },
    rel: ['screen', 'storage'] },

  { id: 'screen', q: { ms: 'Bagaimana pasang skrin dewan?', en: 'How do I set up the hall screen?' },
    k: 'skrin screen dewan hall slideshow projektor projector tv paparan display hdmi tayang',
    a: { ms: 'Buka pautan <b>Skrin dewan</b> (ada dalam emel & dashboard) pada laptop atau smart TV yang disambung ke projektor/TV, dan tekan skrin penuh. Gambar tetamu yang diluluskan terus dipaparkan bersama QR untuk tetamu lain menyertai.',
      en: 'Open the <b>Hall screen</b> link (in your email & dashboard) on a laptop or smart TV connected to the projector/TV and go full screen. Approved guest photos appear live, together with a QR so other guests can join in.' },
    rel: ['album', 'device'] },

  { id: 'music', q: { ms: 'Bagaimana kawal muzik dari iPad?', en: 'How does music control from an iPad work?' },
    k: 'muzik music lagu song songs playlist dj sound bunyi audio speaker pembesar_suara ipad kawal control ketibaan entrance ucapan speech fade main_lagu play_song pengantin_masuk lagu_pengantin',
    a: { ms: 'Buka <b>Konsol Audio</b> di laptop yang disambung ke sistem bunyi dan pilih folder lagu anda (lagu dimainkan terus dari laptop). Imbas QR pada skrin laptop dengan iPad — kemudian main/jeda, lagu seterusnya, kelantangan, <b>Mod Ucapan</b>, fade keluar dan detik majlis (cth. lagu ketibaan pengantin) dengan sekali tekan. Usher juga boleh ambil alih dari Aplikasi Usher. Termasuk dalam Majlis Pro & Prestige.',
      en: 'Open the <b>Audio Console</b> on a laptop connected to the sound system and choose your music folder (songs play straight from the laptop). Scan the QR on the laptop with an iPad — then play/pause, skip, volume, <b>Speech mode</b>, fade-out and programme moments (e.g. the couple\'s entrance song) in one tap. Ushers can take over from the Usher App. Included in Majlis Pro & Prestige.' },
    rel: ['spotify', 'device'] },

  { id: 'spotify', q: { ms: 'Boleh guna Spotify?', en: 'Can I use Spotify?' },
    k: 'spotify youtube apple_music joox streaming strim',
    a: { ms: 'Tidak. Terma Spotify tidak membenarkan integrasi komersial atau main di majlis awam. Gunakan fail lagu anda sendiri (MP3, M4A, WAV) di laptop — ia juga lebih stabil kerana tidak bergantung pada internet.',
      en: 'No. Spotify\'s terms don\'t allow commercial integrations or playing at events. Use your own music files (MP3, M4A, WAV) on the laptop — it\'s also more reliable because it doesn\'t depend on the internet.' },
    rel: ['music'] },

  { id: 'prestige', q: { ms: 'Apa istimewa Majlis Prestige?', en: 'What\'s special about Majlis Prestige?' },
    k: 'prestige mewah luxury premium vip eksklusif exclusive istimewa special korporat high_end',
    a: { ms: '<b>Majlis Prestige</b> {price:prestige} untuk majlis berprestij: daftar masuk QR dengan iPad (sesaat setiap tetamu), tempat duduk automatik, meja VIP & keluarga, amaran ketibaan VIP, pas tetamu dengan nombor meja, kawalan muzik dan <b>laporan ketibaan</b> (siapa hadir, bila & di meja mana). Disetup sendiri: jana pelan meja dalam dashboard, pin VIP, sambung iPad usher dengan kod 6 digit. Skrin petugas dalam Bahasa Inggeris dengan reka bentuk premium.',
      en: '<b>Majlis Prestige</b> {price:prestige} is for distinguished weddings: iPad QR check-in (a second per guest), automatic seating, VIP & family tables, VIP arrival alerts, guest passes with table numbers, music control and an <b>arrival report</b> (who came, when & at which table). Self-setup: generate the table plan in the dashboard, pin VIPs, connect the usher iPad with a 6-digit code. Staff screens are in English with a premium design.' },
    go: [{ ms: 'Pilih Prestige', en: 'Choose Prestige', to: 'checkout.html?plan=prestige' }], rel: ['checkin', 'seating'] },

  { id: 'storage', q: { ms: 'Berapa lama gambar & data disimpan?', en: 'How long are photos & data kept?' },
    k: 'simpan keep berapa_lama how_long disimpan stored storage tempoh period aktif active muat_turun download selepas_majlis after 90',
    a: { ms: 'Pakej aktif sehingga <b>90 hari selepas tarikh majlis</b>, kemudian data dipadam dalam 30 hari. Sebelum itu, eksport senarai tetamu (CSV) dan simpan gambar & video pilihan anda dari tab Photos di dashboard. Anda juga boleh minta pemadaman lebih awal.', en: 'Your plan stays active until <b>90 days after the wedding date</b>; data is then deleted within 30 days. Before that, export the guest list (CSV) and save the photos & videos you want from the Photos tab in your dashboard. You can also ask for earlier deletion.' },
    rel: ['privacy', 'album'] },

  { id: 'privacy', q: { ms: 'Adakah data tetamu selamat?', en: 'Is guest data safe?' },
    k: 'data privasi privacy pdpa selamat safe secure keselamatan security kongsi share jual sell padam delete',
    a: { ms: 'Ya. Data tetamu disimpan khas untuk majlis anda dan hanya digunakan untuk majlis itu — <b>tidak dijual atau dikongsi</b>. Hanya anda & peranti petugas yang anda daftarkan boleh melihat senarai tetamu. Anda boleh minta salinan atau pemadaman data bila-bila masa (PDPA 2010).',
      en: 'Yes. Guest data is stored only for your wedding and used only for it — <b>never sold or shared</b>. Only you and the staff devices you register can see the guest list. You can request a copy or deletion of your data any time (PDPA 2010).' },
    go: [{ ms: 'Baca notis privasi', en: 'Read the privacy notice', to: 'terms.html#privasi' }], rel: ['storage', 'refund'] },

  { id: 'refund', q: { ms: 'Apa polisi pemulangan wang?', en: 'What is the refund policy?' },
    k: 'refund pemulangan bayaran_balik pulang_wang money_back batal cancel cancellation tak_jadi',
    a: { ms: '<b>Pemulangan penuh dalam 7 hari</b> selepas bayaran jika jemputan belum dikongsi kepada tetamu. Selepas jemputan dikongsi atau RSVP diterima, bayaran tidak dikembalikan. Mohon melalui WhatsApp/emel dengan no. pesanan — wang dikembalikan dalam 7–14 hari bekerja.',
      en: '<b>Full refund within 7 days</b> of payment if the invitation hasn\'t been shared with guests. Once it\'s shared or RSVPs come in, payments are non-refundable. Request by WhatsApp/email with your order number — refunds are made within 7–14 working days.' },
    go: [{ ms: 'Baca polisi penuh', en: 'Read the full policy', to: 'terms.html#pemulangan' }], rel: ['postpone', 'human'] },

  { id: 'postpone', q: { ms: 'Bagaimana jika majlis ditangguh?', en: 'What if the wedding is postponed?' },
    k: 'tangguh postpone ditangguh anjak reschedule tukar_tarikh change_date lewat delay tarikh_baru new_date',
    a: { ms: 'Kemas kini tarikh baharu melalui <b>pautan setup</b> anda — jemputan, slot dan peringatan ikut tarikh baharu. Tempoh aktif dikira dari tarikh majlis. Jika ada soalan khusus, WhatsApp kami dengan no. pesanan.',
      en: 'Update the new date through your <b>setup link</b> — the invitation, slots and reminders follow the new date. The active period counts from the wedding date. For anything specific, WhatsApp us with your order number.' },
    go: [{ ms: 'WhatsApp kami', en: 'WhatsApp us', to: 'wa' }], rel: ['edit', 'refund'] },

  { id: 'planner', q: { ms: 'Saya perancang majlis — boleh guna?', en: 'I\'m a wedding planner — can I use it?' },
    k: 'perancang planner wedding_planner vendor syarikat company banyak_majlis many_events pengurus manager dewan venue hotel katering caterer studio borong wholesale',
    a: { ms: 'Buat masa ini setiap majlis klien menggunakan pakej sendiri (Majlis, Pro atau Prestige) dengan dashboard tersendiri — anda boleh uruskannya untuk klien anda. Ruang kerja khas untuk perancang belum tersedia. WhatsApp kami jika anda berminat bekerjasama.',
      en: 'For now, each client wedding uses its own plan (Majlis, Pro or Prestige) with its own dashboard — you can run it for your clients. A dedicated planner workspace isn\'t available yet. WhatsApp us if you\'d like to work together.' },
    go: [{ ms: 'Minta demo di WhatsApp', en: 'Ask for a demo on WhatsApp', to: 'wa' }], rel: ['prestige', 'plans'] },

  { id: 'language', q: { ms: 'Ada Bahasa Inggeris?', en: 'Is it available in English?' },
    k: 'bahasa language inggeris english melayu malay bm dwibahasa bilingual',
    a: { ms: 'Ya. Jemputan & halaman tetamu ada <b>Bahasa Melayu dan Inggeris</b> — tetamu boleh tukar sendiri. Skrin petugas Majlis Prestige dalam Bahasa Inggeris.', en: 'Yes. The invitation & guest pages are in <b>Malay and English</b> — guests can switch themselves. Majlis Prestige staff screens are in English.' },
    rel: ['themes', 'noapp'] },

  { id: 'signin', q: { ms: 'Bagaimana buka semula majlis saya?', en: 'How do I get back to my wedding?' },
    k: 'log_masuk login sign_in signin akaun account majlis_saya my_wedding buka_semula get_back hilang_pautan lost_link pautan_setup edit_semula kata_laluan password kod code',
    a: { ms: 'Mudah — tak perlu cari emel. Pergi ke <b>majlisora.com/account</b>, masukkan emel pembelian anda dan kod 6 digit yang kami hantar. Semua majlis anda dipaparkan: buka dashboard (tanpa kunci), lihat jemputan, kongsi di WhatsApp atau edit maklumat.',
      en: 'Easy — no need to find the email. Go to <b>majlisora.com/account</b>, enter your purchase email and the 6-digit code we send. All your weddings are listed: open the dashboard (no key needed), view the invitation, share on WhatsApp or edit details.' },
    go: [{ ms: 'Log masuk', en: 'Sign in', to: 'account.html' }], rel: ['dashboard', 'edit', 'noemail'] },

  { id: 'dashboard', q: { ms: 'Bagaimana masuk dashboard?', en: 'How do I open my dashboard?' },
    k: 'dashboard papan_pemuka admin log_masuk login masuk kunci key kata_laluan password urus manage',
    a: { ms: 'Pautan <b>Dashboard</b> dan kunci admin ada dalam emel “majlis anda sudah live”. Dari dashboard anda pantau RSVP, urus kumpulan, aturcara, foto, peranti usher & pelan meja. Jangan kongsi kunci admin dengan tetamu.',
      en: 'Your <b>Dashboard</b> link and admin key are in the “your wedding is live” email. From the dashboard you track RSVPs and manage groups, programme, photos, usher devices & the table plan. Don\'t share the admin key with guests.' },
    rel: ['usher', 'edit', 'noemail'] },

  { id: 'human', q: { ms: 'Saya nak bercakap dengan manusia', en: 'I\'d like to talk to a person' },
    k: 'manusia human orang person staff admin hubungi contact bercakap talk cakap call telefon whatsapp_kami support sokongan bantuan help tolong',
    a: { ms: 'Sudah tentu. Tekan butang di bawah untuk WhatsApp pasukan MAJLISORA — soalan anda akan disertakan supaya anda tidak perlu taip semula.', en: 'Of course. Tap below to WhatsApp the MAJLISORA team — your question is included so you don\'t need to type it again.' },
    go: [{ ms: 'WhatsApp pasukan kami', en: 'WhatsApp our team', to: 'wa' }], rel: [] }
];
// Topics shown when the chat opens
window.ORA_START = ['plans', 'perintis', 'choose', 'checkin', 'music', 'pay'];
