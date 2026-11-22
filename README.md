## Multipemain online (V9.2)
Tombol **ONLINE** di menu utama. Tanpa server sendiri: WebRTC peer-to-peer lewat PeerJS, jalan di GitHub Pages.
- **Host**: ONLINE > BUAT RUANG > pilih VERSUS atau CO-OP > ATUR TIM & MULAI > pilih tim seperti biasa > MULAI. Bagikan kode 4 huruf.
- **Tamu**: ONLINE > isi kode > GABUNG. Game mulai otomatis saat host menekan MULAI.
- **Versus**: host tim kiri, tamu tim kanan. **Co-op**: berdua satu tim melawan bot.
- Host menjalankan seluruh pertandingan, jadi tab host harus tetap terbuka di depan. Klub impor kustom belum didukung online.

# Ultimate Football 3D: PS1 Edition (v8)

Prototipe sepak bola 2D offline untuk tugas sekolah, bukan game resmi EA Sports atau klub mana pun. Nama dan logo adalah milik pemegang hak masing-masing; paket ini tidak menyatakan atau memberikan lisensi. Pemakaian dan pembagian bergantung pada hak yang berlaku.

Versi ini mengganti gambar pemain sederhana dengan sprite pemain realistis yang dibuat memakai GPT Image 2.5 Sunburst, serta gerakan kaki sederhana untuk lari dan menendang. Gerakan masih berupa animasi 2D, bukan animasi gerak 3D.

Logo bersumber dari https://github.com/luukhopman/football-logos (koleksi 2026/27). Pencantuman sumber bukan izin atau bukti afiliasi. Data liga mungkin berbeda dari susunan saat ini. Nama dan nomor punggung pemain untuk 100 klub (Premier League, LaLiga, Serie A, Bundesliga, Ligue 1, dan 4 klub Portugal) diisi dari ingatan dan data transfer musim panas 2026; klub lain memakai nama pemain fiktif (dibuat acak per negara, bukan orang sungguhan); beberapa klub UEFA (mis. Galatasaray, Rangers, Plzeň, Maccabi Tel Aviv, CFR Cluj) memakai skuad dari UEFA.com 2026/27. Data belum diverifikasi resmi. Warna jersey dibuat dari logo dan bukan desain resmi. Peringkat dan atribut juga ilustrasi.

Menu utama menyediakan Quick Match dan pengaturan target 30, 45, atau 60 FPS. FPS aktual bergantung pada perangkat dan browser, sehingga 25 FPS minimum tidak dijamin. Animasi lari, tendang dan rebut dibuat secara prosedural.

## Install di Termux

Simpan `ultimate-football-realistic.zip` di folder Download. Kalau server versi lama masih berjalan, kembali ke Termux lalu tekan **Ctrl+C** untuk menghentikannya. Kemudian:

```sh
cd ~/storage/downloads
unzip -o ultimate-football-realistic.zip
cd ultimate-football-realistic
python -m http.server 8080 --bind 127.0.0.1
```

Kalau belum pernah memberi akses penyimpanan ke Termux, jalankan `termux-setup-storage` lalu izinkan akses Android. Kalau Python atau unzip belum terpasang: `pkg update` lalu `pkg install python unzip`.

Biarkan Termux tetap berjalan. Buka **http://127.0.0.1:8080** di browser, putar ponsel ke horizontal, dan tekan **LAYAR PENUH** bila browser mengizinkan. Jangan buka file HTML langsung karena data tim dibaca lewat server lokal. Game tidak memerlukan internet setelah file terunduh. Hentikan server dengan Ctrl+C. Ikuti perintah dengan spasi antara `8080` dan `--bind`.

## Kontrol

- Joystick kiri: gerakkan pemain. Lepas untuk berhenti.
- LARI: tahan untuk sprint, termasuk saat menggerakkan joystick.
- GANTI: pilih rekan yang lebih sesuai, atau rekan yang menguasai bola.
- UMPAN: ketuk untuk operan pendek; tahan untuk umpan terobosan; tahan LARI lalu ketuk UMPAN untuk bola lambung.
- TEMBAK: ketuk atau tahan untuk mengisi tenaga tembakan.
- Saat pemain yang dipilih tidak menguasai bola, UMPAN berubah jadi REBUT dan TEMBAK jadi TEKAN. Keduanya mencoba merebut bola. Tombol GANTI tetap tersedia.
- Saat menguasai bola, tahan LARI lalu tekan GANTI untuk gerakan skill sederhana.
- Jeda di kanan skor untuk melihat panduan visual, melanjutkan, atau kembali ke menu. Radar di bawah menampilkan posisi semua pemain.

Desktop untuk pengujian: panah atau WASD, Shift lari, Z umpan, X tembak, C terobosan, V lambung, Q ganti, E rebut, F skill.

## Import tim JSON

Tekan **+ TIM** di menu untuk mengimpor berkas JSON. Tim tersimpan di localStorage browser perangkat tersebut dan akan hilang jika data browser dihapus. Formatnya memiliki objek `club` dengan `id`, `name`, `short` dan `kits.home` / `kits.away` dalam warna hex enam digit, serta array `players` berisi minimal 11 pemain dengan `id` dan `name` unik. Sebelas pemain pertama menjadi starting XI. Tambahan atribut seperti `number`, `pace`, `shooting`, `passing` dan `defending` juga dapat digunakan. ID tim dan pemain tidak boleh sama dengan ID yang sudah ada. Impor CSV belum tersedia.

## Isi dan batasan

Logo klub nyata ditampilkan di pemilihan dan skor. Warna jersey yang dipilih dipakai di pertandingan; game menolak kombinasi warna yang terlalu mirip. Pertandingan memiliki 22 pemain, kiper dengan AI dasar, 7 formasi, stamina, umpan, tembak, skor, gol, throw-in, corner, goal kick, babak kedua dan full-time.

Animasi sprite bersifat prosedural sederhana, bukan motion capture; motif jersey di preview belum muncul pada pemain. AI dan animasi belum setara game komersial; tidak ada offside, kartu, penalti, pergantian pemain, cuaca, audio atau mode karier/liga/turnamen. Pilihan kesulitan hanya mengubah beberapa keputusan AI.

## Pengujian

Jalankan `node --experimental-default-type=module tests/core.mjs` untuk memeriksa logika dasar. Versi ini belum diuji pada perangkat Android fisik atau untuk performa FPS pada beragam ponsel.


## Upgrade: frame-by-frame sprite animation (v2)

- `tools/gen_sprites.py` generates every sheet (needs Pillow): `python3 tools/gen_sprites.py` (or name a few: `... run sprint`).
  53 animations x 8 directions (row order E,SE,S,SW,W,NW,N,NE). Each animation = `name.png` (body) + `name_kit.png` (greyscale shirt, tinted in-game per club colour).
- `assets/animations/animation-config.json`: frame size, frame count, frame duration, loop, priority, stride, contact frame, ball-touch frames.
- `js/animation/`: `SpriteAnimator` (delta-time frames), `AnimationManager` (loading, tint cache with pixel budget per graphics level), `AnimationStateMachine` (picks animations, priorities, crossfade, chaining fall -> get up), `DirectionController` (8 directions with hysteresis).
- Kicks leave the boot on the animation's contact frame; dribble pushes the ball on the foot-touch frames; keeper picks catch / punch / dive / jump-save from the shot path.
- Controls added: tap SHOOT + SPRINT = chip shot; TACKLE while sprinting = sliding tackle; SHOOT/REBUT near a high ball = volley / bicycle kick; high balls trigger headers automatically.
- Sprite sizes: 64px (most), 96px (long actions, tackles, jumps), 112px (goalkeeper). Graphics Low/Medium/High scale sprite memory to 50% / 75% / 100%.
- Run via a local server: `python3 -m http.server` then open http://localhost:8000


## Round 2
- 18 more animations (skills step-over / roulette / rainbow flick, fast dribble sprint, jockey, cutting turn, throw-in, knee-slide + arms-wide celebration, forward fall + get-up, stretch warm-up, chest control; keeper: low dive, high catch, roll throw, back-step) = 376 new frames per direction (3008 new sprite images). Medium/High also blend between neighbouring frames at draw time.
- `tools/build_data.py`: real-world OVR for every club, kit colours read from each club badge (hand-made kits + stripe/hoop/half styles for ~60 big clubs), `data/league-meta.json` (league emblems), player stats scaled by club OVR.
- Menu: league emblem rail -> club grid with OVR. Hub shows the league strip.

## v4.1
- Logo liga resmi (assets/leagues/CODE.png): EPL, BUN, SA, LL, L1, POR, ERE, BEL, TUR, POL.
- 15 liga lain memakai emblem buatan sendiri (js/teamVisuals.js, objek G). Untuk menggantinya, taruh PNG di assets/leagues/CODE.png dan tambahkan kodenya ke set REAL.
- Kontrol: joystick mengambang, kurva analog, arah umpan/tembakan mengikuti stik, ganti pemain otomatis, getar, ukuran tombol (Pengaturan).

## v4.2
- Semua 25 liga memakai logo asli di assets/leagues/KODE.png (piringan bundar seragam).
- Ukuran tombol aksi (default 115%) dan joystick (default 110%) bisa diatur lewat slider di Pengaturan (80%-150%).


## v5

**Bug fix: pemain jalan mundur / sprite satu arah.** Penyebab: `p.face` (arah hadap untuk menonton bola) tidak pernah di-reset pada pemain yang kamu kendalikan, jadi ia berlari ke arah mana saja tetapi sprite tetap menghadap ke depan dan memainkan `backward`/`sidestep`. Sekarang arah gambar mengikuti arah gerak; hadap-bola (strafe) hanya dipakai saat kecepatan rendah (menekan lawan, kiper). `node --experimental-default-type=module tests/anim_sim.mjs` mengukur ini secara headless.

**Animasi: 71 -> 225 animasi, 1.420 -> 4.658 frame per arah** (x8 arah x2 lapisan = 74.528 gambar sprite). Dibuat oleh `tools/gen_sprites_v5.py` (+ `v5_poses_a.py`, `v5_poses_b.py`). Isi baru: lari lelah/santai/kepala tegak/sprint condong, backpedal, strafe, 6 variasi dribel, 13 idle, 6 pemanasan, 18 selebrasi (backflip, pesawat, dab, flex...), 7 ekspresi kecewa, protes/bertepuk, 16 skill (elastico, flip-flap, Cruyff turn, sombrero...), 20+ variasi operan/tembakan/sundulan (backheel, outside, one-touch, finesse, knuckle, rabona, scissor kick, diving header), tekel (block, poke, hook, slide block), tendangan bola mati (corner, free kick, penalti, kick-off), kram/terpeleset/cedera, kiper (tip, dive tinggi, smother, claim, drop-kick, dll).
Dipakai di game: variasi lari tergantung stamina, idle acak (membetulkan kaus kaki, mengikat sepatu, juggling...), selebrasi berlari/berbeda untuk pencetak gol, rekan, lawan dan kiper, reaksi saat tembakan gagal/ditangkap, tekel & jatuh bervariasi, skill dengan efek gerak nyata. Transisi antar arah di-crossfade.

**Jersey (v9, data nyata musim 2026/27):** sponsor dada, merek apparel dan motif kit kandang kini mengikuti dunia nyata, tanpa nama fiktif. Data ada di `data/kits-real.json`: `clubs[id].sponsor` (`[baris1, baris2?]`), `clubs[id].maker` (Adidas, Nike, Puma, Hummel, Macron, Castore, Joma, Kappa, Umbro, EA7, New Balance, Mizuno, Jako, Kelme, dst.) dan `home[id]` = `[warna utama, warna kedua, motif]` dengan motif `solid, stripes, hoops, halves, sash, band, vband, sleeves`. Cakupan: sponsor + merek + motif penuh untuk Premier League, LaLiga, Bundesliga, Serie A dan Ligue 1 (92 klub dengan sponsor dada); merek apparel untuk sebagian klub liga lain (Benfica, Porto, Sporting, Celtic, Rangers, Ajax, Galatasaray, Fenerbahce, Besiktas, dll). Klub tanpa entri verifikasi tidak menampilkan sponsor atau logo merek (kosong, bukan karangan). Jersey tandang/ketiga memakai warna data klub dengan motif polos/stripes/hoops/halves saja (motif acak chevron/checker/gradient dihapus). Logo Adidas dan Nike digambar sebagai vektor sederhana; merek lain sebagai tulisan wordmark kecil. Nama dan logo merek adalah milik pemiliknya; untuk rilis publik/komersial perlu lisensi. Tambah klub baru cukup dengan menambah entri di `data/kits-real.json`. Tes: `tests/kit.mjs`.
Graphics Low hanya menggambar dekal jersey di dekat bola.

Tes: `tests/core.mjs`, `tests/anim_sim.mjs`, `tests/kit.mjs`. Belum diuji di perangkat Android fisik.


## v6: 3D bergaya PS1
- Render sepenuhnya diganti WebGL (tanpa library luar, bisa offline): `js/gl/engine.js` (vertex snapping, tekstur affine, resolusi internal rendah 200/240/300p sesuai Grafis, dither 15-bit, kabut), `js/gl/humanoid.js` (satu badan kontinu ~900 segitiga + rangka 13 tulang + tekstur 128x256 per pemain: wajah, rambut, jersey, kaos kaki, sepatu), `js/gl/poses.js` (pose prosedural untuk 225 nama animasi), `js/gl/world.js` (lapangan, tribun, gawang+jaring, bola ikosahedron, bayangan blob).
- Logika game (fisika, AI, kontrol, state machine animasi) tidak berubah. Jersey memakai pola, logo, sponsor dan nomor punggung dari sistem kit lama.
- Sprite sheet 2D dihapus dari paket (ukuran jauh lebih kecil). Jalankan seperti biasa: `python -m http.server 8080 --bind 127.0.0.1`.


## v8: animasi (halus + 165 animasi baru)

Fokus v8 hanya animasi. **Rebut (standing tackle, tackle_*) dan sliding tidak diubah sama sekali**: pose, timing, dan logikanya persis v7 (kode mereka tetap memakai interpolasi lama lewat `LEGACY_RE` di `js/gl/poses.js`).

**Penghalusan (semua animasi lain)**
- `js/gl/pmath.js`: interpolasi keyframe lama berhenti di setiap key (smoothstep). Sekarang memakai spline Hermite monoton, jadi kecepatan sendi kontinu dan tidak overshoot (lutut tidak bisa menekuk terbalik).
- `js/gl/gait.js`: siklus lari/jalan baru. Lutut menekuk maksimal tepat setelah kaki lepas tanah, ada tekukan "menerima beban" setelah tumit menyentuh, pergelangan kaki berurutan (tumit, rata, dorong), panggul turun di sisi kaki ayun, lengan sedikit tertinggal dari kaki.
- `js/gl/blend.js`: pergantian animasi memakai cross-fade 0,16 dtk (0,07 dtk untuk tendangan agar kontak bola tetap tepat), kecepatan pelacakan berbeda per bagian tubuh (kepala paling lambat, jadi ada efek follow-through), badan condong ke depan saat berakselerasi, ke belakang saat mengerem, dan miring ke dalam belokan.
- Perbaikan bug v7: pemain yang memilih gerakan idle "sticky" (mis. `warm_high_knees`) tidak bisa lagi terjebak di pose itu saat mulai berlari.

**165 animasi baru** (`js/gl/poses8_*.js`, metadata digabung ke `assets/animations/animation-config.json` oleh `tools/gen_v8_config.mjs`):
- Tembakan 17, umpan 10, sapuan 3, sundulan 6, kontrol bola 10
- Skill move 28, gaya dribbling 20 (bola ikut dekat/jauh/menyamping sesuai gaya)
- Gerak umum 17 (lari, belok kiri/kanan, berhenti selip, start ledakan, melompati tekel, dll), kiper 11, selebrasi 20, idle 13, reaksi 10

Dipakai di game: pemilihan umpan/tembakan di `pickAnim` (`js/match.js`) memakai jarak gawang, kecepatan, tekanan lawan, lengkungan, dan waktu menahan bola. Tombol skill (GANTI + LARI) memilih trik sesuai arah stik (maju, samping, mundur). Kontrol pertama bola (`js/physics.js`) memilih sesuai tinggi bola. Kiper memilih satu tangan, kaki, atau bintang laut.

Tendangan darat sudah dihitung ulang (`tools/tune_kicks.mjs`) agar sepatu tepat di bola pada frame kontak.

**Tes**: `tests/poses8.mjs` (semua 390 animasi: tanpa NaN, rentang sendi, tidak menembus tanah, jangkauan kontak), `tests/v8_coverage.mjs` (animasi mana yang benar-benar muncul di pertandingan simulasi), plus `core.mjs` dan `anim_sim.mjs`. Belum diuji visual di ponsel/WebGL sungguhan; hanya diperiksa lewat gambar kerangka dan angka.


## v9
- Jersey nyata: sponsor, merek apparel dan motif kandang asli (lihat bagian Jersey). `data/sponsors.json` diganti `data/kits-real.json`.
- Catatan data: sponsor Chelsea (Circle) dan beberapa sponsor Ligue 1 (Angers, Auxerre) tidak diisi/diragukan karena sumber saling bertentangan; Sunderland, Lazio, Alaves dan Real Sociedad tanpa sponsor dada yang terverifikasi.

## v9.1
- Ditambah data nyata 2026/27: Eredivisie (18 klub, sponsor + merek), Primeira Liga (18 klub, sponsor + merek), Süper Lig (merek apparel; sponsor dada baru Beşiktaş), plus beberapa merek (Union SG, Lech Poznań).
- Belum: Belgia, Skotlandia, Austria, Swiss, Yunani, Ceko, Denmark, Norwegia, Swedia, Kroasia, Serbia, Polandia, Rumania, Ukraina, Israel, Bulgaria, Rusia (jersey polos tanpa sponsor/merek).

**Jersey v10 (pelengkap data kit):** `tools/fill_kits_v10.py` menambah data untuk Real Sociedad (sponsor Baghdadi Capital), motif kandang 15 klub liga besar yang tadinya polos, serta merek apparel musim 2026/27 dan motif kandang untuk Belgia, Skotlandia, Austria, Swiss, Yunani, Denmark dan Ceko. Merek dari daftar supplier 2026/27 (Football Kit Archive, Footy Headlines). Rangers diperbarui dari Hummel ke Umbro. Motif klub di liga UCL diambil dari identitas klub yang sudah lama, belum dicocokkan dengan kit retail 2026/27. Klub tanpa sumber yang meyakinkan sengaja dibiarkan kosong. Sunderland, Elche dan Lazio memang tanpa sponsor dada utama.

**Jersey v11:** `tools/fill_kits_v11.py` menambah motif kandang untuk klub liga pengirim wakil UCL/UEL (Eredivisie, Liga Portugal, Süper Lig, Serbia, Kroasia, Polandia, Swedia, Norwegia, Ukraina, Israel, Rumania, Bulgaria). Sumbernya identitas klub 2024-25/2025-26, bukan kit retail 2026/27. Merek: Dinamo Zagreb (Nike), Bodø/Glimt dan Shakhtar (Adidas). Sponsor dada tidak diisi karena belum ada sumber yang bisa diverifikasi.

**Jersey v12:** `tools/fill_kits_v12.py` melengkapi merek dan sponsor dada 12 klub Superliga Denmark dari tabel kit Wikipedia (sponsor per musim 2024/25, belum diperbarui di sumbernya).

**Jersey v13:** `tools/fill_kits_v13.py` melengkapi merek dan sponsor dada 15 klub Belgia dari tabel kit Wikipedia 2025/26.

**Jersey v14:** `tools/fill_kits_v14.py` melengkapi merek dan sponsor dada 11 klub Skotlandia (sumber Wikipedia 2025/26; Aberdeen Macron dan Hibernian Reebok untuk 2026/27).

**Jersey v15:** `tools/fill_kits_v15.py` melengkapi merek dan sponsor dada 12 klub Austria (sumber Wikipedia 2025/26; Rapid Mizuno untuk 2026/27, Salzburg kini Puma).

**Jersey v16 (2026/27):** `tools/fill_kits_v16.py`: Skotlandia (12 klub) dan Super League Yunani (14 klub) disalin dari tabel kit Wikipedia musim 2026/27: merek dan sponsor dada. Perubahan dari v14: sponsor Falkirk (McEwan Fraser Legal), Motherwell (Lime), St Johnstone (MandM).

**Jersey v17 (2026/27):** `tools/fill_kits_v17.py`: Süper Lig 18 klub (merek + sponsor dada pertama dari tabel Wikipedia 2026/27; Alanyaspor, Eyüpspor, Gaziantep memang tanpa sponsor dada). Motif kandang Sparta Rotterdam dan NEC (identitas klub, bukan retail 2026/27).

**Jersey v18 (2026/27):** `tools/fill_kits_v18.py`: Swiss: merek 8 klub (Young Boys Nike + yuh, Lugano Erreà + Chatur Hotels, Luzern Erreà + Otto's, Basel/Lausanne/Thun Macron, Vaduz Puma, Servette Adidas). Ceko: Zbrojovka Puma, Pardubice Joma, Jablonec Macron, Liberec (Nike, Tipsport, kandang hitam/biru langit), Plzeň (Macron, Doosan). Hanya data yang ada sumbernya; sisanya sengaja dikosongkan.

**Jersey v19-v25 (2026/27, lanjutan):** `tools/fill_kits_v19.py` sampai `v25.py`: Ekstraklasa Polandia, HNL Kroasia, Super liga Srbije (hanya merek), Eliteserien, Allsvenskan, SuperLiga Rumania, First League Bulgaria. Sumber: tabel kit Wikipedia (2026/27 bila ada, jika tidak 2025/26) ditambah koreksi FH/FKA untuk pergantian merek 2026/27. Belum: Israel, Ukraina, Rusia, sponsor Ceko, sisa Swiss, motif kandang klub kecil.

**Jersey v26-v28 (2026/27):** Israel (12 klub; Beitar memakai kit sendiri BJR), Ukraina (14 klub), Rusia (14 klub; Akron, Krasnodar, Rubin, Dinamo Makhachkala, Lokomotiv buat kit sendiri sejak 2026/27). Sumber sama seperti v19-v25.

**Jersey v29 (2026/27):** `tools/fill_kits_v29.py`: Swiss: Sion Macron, St. Gallen Puma (St.Galler KB), Zürich Castore, Grasshopper Adidas. Eredivisie: 16 merek di data sudah dicocokkan dengan daftar kit 2026/27 (FKA/Flashscore), tidak ada yang berubah.

**Jersey v30:** Sigma Olomouc Adidas. Liga Portugal 2026/27 dicocokkan dengan tabel Wikipedia: merek dan sponsor utama 18 klub sudah sesuai, tidak ada perubahan.


## Tampilan pemain
Warna kulit, rambut, gaya rambut, dan jenggot disimpan per pemain di `data/players.json` (field `look`: s=kulit 0-7, h=rambut 0-9, st=gaya, b=jenggot). Sekitar 360 pemain terkenal diatur dari ingatan (perkiraan kasar, bukan data resmi); pemain lain memakai sebaran acak yang disesuaikan negara klub. Diatur ulang dengan `python3 tools/apply_looks.py`; daftar khusus ada di file itu.


## v9: model pemain HD (gaya PS3)
- Model lama (±900 segitiga, tekstur 128x256, efek PS1) diganti model HD: `js/gl/hd_geo.js` (mesh) dan `js/gl/hd_paint.js` (tekstur). Rig 13 tulang sama, jadi semua animasi lama tetap berfungsi.
- Badan: loft mulus dengan otot (dada, paha, betis, tulang kering), tangan, sepatu bola; kepala dengan hidung, alis, tulang pipi, bibir, dagu, telinga.
- Rambut sekarang mesh terpisah (buzz, fade, short, slick, medium, long, afro) yang tumbuh dari permukaan kepala, jadi tidak bisa tembus lagi.
- Tekstur 512x512 per pemain (256 di Low), mipmap + anisotropic; wajah, mata, alis, jenggot dilukis per-texel dari geometri kepala.
- Engine: pencahayaan per-piksel + rim + specular, tanpa vertex snapping, UV perspective-correct, FXAA ringan. Resolusi render: Low 400, Medium 560, High 760.
- Detail mesh per kualitas: High ±13.7k segitiga/pemain, Medium ±7k, Low ±3.8k.
- Pratinjau model: jalankan server lalu buka `tests/model-viewer.html?m=full&n=5` (juga `m=face&i=2`, `pose=run`).

## v9.1: bentuk badan, celana, variasi tinggi & berat
- Celana sekarang bagian dari kaki (celana longgar sampai atas lutut) dan baju punya ujung bawah sendiri, jadi tidak ada lagi permukaan yang saling potong (tepi bergerigi).
- Bahu, leher, dada, tangan, paha, betis, dan sepatu diperbaiki; kepala diperbesar 7% (proporsi game bola modern).
- Variasi tinggi & berat per pemain (deterministik dari id pemain, dipengaruhi posisi): tinggi 1.64 m sampai 2.03 m (kiper & bek lebih tinggi, winger lebih pendek), plus lebar badan dan "bulk" lewat shader (`uFat`: bahu, perut, paha, lengan membesar atau mengecil sedikit). Lihat `playerLookHD` di `js/gl/hd_paint.js`.
- Gaya rambut baru: quiff, curly, side-part, dan tepi rambut lebih alami (tidak mangkuk).
- Wajah: alis, mata, bibir, hidung lebih jelas; jenggot dan kumis lebih rapi.

## v9.2: perbaikan model pemain (tahap 1)
- Atlas tekstur High naik ke 1024 px (Medium 512, Low 256): mata, alis, bibir dan jenggot jauh lebih tajam.
- Garis rambut halus (tidak lagi bintik-bintik), pelipis agak masuk ke belakang; rambut tetap mesh terpisah yang tumbuh dari permukaan kepala (tidak tembus).
- Mata dilukis dengan sklera berbayang, iris bergradasi + cincin gelap + pantulan cahaya; ujung hidung sedikit kemerahan; hidung dipendekkan.
- Sambungan bahu-lengan dihaluskan (tidak ada lagi "anak tangga" di bahu).
- Batasan: model ini masih dibangkitkan lewat kode. Untuk tampilan orang sungguhan ala FIFA/PES PS3 diperlukan model GLB berrig hasil pahat atau scan (aset luar). Lihat catatan di chat.
