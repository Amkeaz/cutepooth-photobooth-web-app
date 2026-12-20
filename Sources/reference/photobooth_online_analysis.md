# Analisis Arsitektur & Alur Web: `photobooth-online.com` (`/id/capture`)

> **Sumber Observasi:** Hasil inspeksi langsung halaman `https://www.photobooth-online.com/id/capture` beserta rute terkait (`/id`, `/id/customize`, `/id/templates`, `/id/long-distance-photo-booth`, `/id/together`, `/id/christmas-photo-booth`, `/id/privacy`, dll.).  
> **Catatan Sistem:** Seluruh proses inti photo booth (pengambilan foto/GIF, rendering kanvas, filter, stiker, ekspor PNG/GIF/Video) berjalan **client-side di browser tanpa akun/login**.

---

## 1. Full Flowchart (Alur Sistem & Pengguna End-to-End)

Diagram berikut memetakan alur lengkap mulai dari titik masuk pengguna, pengaturan studio `/id/capture`, percabangan mode solo maupun LDR (`/id/together`), hingga pengeditan dan ekspor di `/id/customize`.

```mermaid
flowchart TD
    Start(["Mulai: Akses Website"]) --> Entry{"Titik Masuk Pengguna"}
    Entry -->|"/id (Home)"| Home["Pilih CTA: Mulai Photo Booth / Foto Bareng / 20 Sample Strip"]
    Entry -->|"/id/templates"| Gallery["Pilih 1 dari 138 Templat di 14 Kategori"]
    Entry -->|"Theme Page (mis. /id/polaroid-maker)"| ThemePage["Halaman Tema Khusus"]
    Entry -->|"Langsung /id/capture"| CaptureInit["Muat Studio /id/capture"]

    Home --> CaptureInit
    Gallery -->|"Query ?templateId=...&layout=..."| CaptureInit
    ThemePage --> CaptureInit

    CaptureInit --> ParseParams["Baca Query Params (templateId default: vintage-sepia, layout, mode)"]
    ParseParams --> ModeSelect{"Pilih Mode atau Kolaborasi"}

    ModeSelect -->|"Klik Foto bareng dari mana saja"| TogetherRoute["Buka /id/together?templateId=..."]
    ModeSelect -->|"Mode Foto / GIF"| SetupBooth["Pilih Mode (Foto / GIF) & Tata Letak (1x2, 1x3, 1x4, 2x2, 2x3, 3x3, 1x1)"]

    subgraph LDR_Flow ["Alur Foto Bareng / LDR (/id/together)"]
        TogetherRoute --> LDRChoice{"Host atau Tamu?"}
        LDRChoice -->|"Host: Mulai photobooth"| CreateRoom["Buat Kode Ruang 6 Huruf (?room=XXXXXX)"]
        LDRChoice -->|"Tamu: Masukkan Kode / Buka Link"| JoinRoom["Gabung Ruang dengan Kamera"]
        CreateRoom --> WaitPeer["Bagikan Link/Kode & Tunggu Teman"]
        JoinRoom --> WaitPeer
        WaitPeer --> WebRTCSync["Koneksi WebRTC P2P (Fallback: Server Relay Ephemeral)"]
        WebRTCSync --> SyncCountdown["Hitung Mundur Tersinkronisasi (4 Frame Split Kamu + Teman)"]
        SyncCountdown --> SplitStripReady["Strip 4 Foto Terbentuk di Masing-masing Perangkat"]
    end

    SetupBooth -->|"Jika mode=gif"| GifDefault["Default Layout Otomatis ke 1x1 (1 Slot)"]
    SetupBooth -->|"Jika mode=foto"| PhotoLayout["Gunakan Layout Terpilih (Default 1x4 = 4 Slot)"]

    GifDefault --> TimerSelect["Pilih Timer: Langsung (0s) atau 3 detik"]
    PhotoLayout --> TimerSelect
    TimerSelect --> CamCheck{"Izin Kamera Tersedia?"}

    CamCheck -->|"Ya"| LiveFeed["Tampilkan Live Webcam Preview di Stage Kiri"]
    CamCheck -->|"Tidak / Ditolak"| NoCamState["Tampilkan Ikon Kamera Tidak Tersedia (Tetap Bisa Unggah / Capture)"]

    LiveFeed --> CaptureLoop
    NoCamState --> CaptureLoop

    subgraph Capture_Loop ["Loop Pengisian Slot Foto (1..N)"]
        CaptureLoop{"Slot Kosong Tersisa > 0?"}
        CaptureLoop -->|"Ya - Pilih Ambil Foto"| CountdownCheck{"Timer = 3 detik?"}
        CountdownCheck -->|"Ya"| Run3s["Jalankan Hitung Mundur 3..2..1"]
        CountdownCheck -->|"Tidak (Langsung)"| DrawFrame["Tangkap Frame ke Kanvas Lokal"]
        Run3s --> DrawFrame
        CaptureLoop -->|"Ya - Pilih Unggah Foto"| FilePicker["Buka File Picker Lokal"]
        FilePicker --> DrawFrame
        DrawFrame --> SaveLocal["Simpan Slot ke Browser localStorage (capturedPhotos)"]
        SaveLocal --> TapThumb{"Klik Thumbnail Slot Terisi?"}
        TapThumb -->|"Tidak"| CaptureLoop
        TapThumb -->|"Ya (Mode Inspeksi Slot)"| SlotAction{"Aksi Slot N"}
        SlotAction -->|"Ambil ulang foto ini"| DrawFrame
        SlotAction -->|"Ganti dengan unggahan"| FilePicker
        SlotAction -->|"Batal"| CaptureLoop
    end

    CaptureLoop -->|"Semua Slot Terisi (N/N)"| ReadyReview{"Aksi Setelah Penuh"}
    ReadyReview -->|"Ulangi"| ResetSlots["Kosongkan Semua Slot & Ulangi"]
    ResetSlots --> CaptureLoop
    ReadyReview -->|"Lanjut"| GoCustomize["Navigasi ke /id/customize?templateId=..."]
    SplitStripReady --> GoCustomize

    subgraph Customize_Studio ["Studio Edit & Ekspor (/id/customize)"]
        GoCustomize --> LoadAssets["Muat Foto & Konfigurasi dari localStorage"]
        LoadAssets --> RenderPreview["Render Live Strip Preview di Panel Kiri"]
        RenderPreview --> EditChoice{"Pilih Kustomisasi"}
        EditChoice -->|"Template"| PickTemplate["Pilih dari 14 Tab Tema / 138 Templat (Update ?templateId)"]
        EditChoice -->|"Warna Latar"| PickColor["Pilih 1 dari 13 Warna Swatch"]
        EditChoice -->|"Pola Latar"| PickPattern["Pilih 1 dari 7 Pola (Polos, Titik, Kisi, dll.)"]
        EditChoice -->|"Filter"| PickFilter["Pilih 1 dari 15 Filter Preset"]
        EditChoice -->|"Stiker"| PlaceSticker["Pilih dari 33 Stiker & Ketuk Preview untuk Menempel"]
        EditChoice -->|"Atur Stiker"| ModalSticker["Buka Modal: Geser, Putar, Ubah Ukuran, Reset, Hapus"]
        EditChoice -->|"Teks Bawah"| EditText["Ubah Teks Caption (Default: photobooth-online.com)"]
        EditChoice -->|"Perbesar"| ModalZoom["Buka Modal Pratinjau Diperbesar"]

        PickTemplate --> RenderPreview
        PickColor --> RenderPreview
        PickPattern --> RenderPreview
        PickFilter --> RenderPreview
        PlaceSticker --> RenderPreview
        ModalSticker --> RenderPreview
        EditText --> RenderPreview
        ModalZoom --> RenderPreview

        RenderPreview --> ActionOut{"Aksi Akhir"}
        ActionOut -->|"Ambil ulang foto"| BackCapture["Kembali ke /id/capture (Foto Tetap Tersimpan)"]
        ActionOut -->|"Mulai lagi"| ClearAll["Reset Sesi & Kembali ke Awal"]
        ActionOut -->|"Unduh Strip Foto / GIF"| ExportImg["Render Client-Side PNG / GIF + Efek Salju (Jika Natal)"]
        ActionOut -->|"Unduh sebagai Video"| ModalVideo["Render Video Client-Side -> Simpan Video"]
        ActionOut -->|"Bagikan ke Teman"| ModalShare["Pilih Foto/Video -> IG Story (9:16), IG Post (4:5), TikTok, Link"]
    end

    ExportImg --> PostDownload["Tampilkan Kartu Pasca-Unduh: Gantung di Pohon Natal & Ajak LDR"]
    ModalShare -->|"Pilih Pohon Natal"| SubmitWall{"Kirim ke Dinding Pohon Natal?"}
    PostDownload -->|"Gantung Strip"| SubmitWall
    SubmitWall -->|"Ya (Konfirmasi Usia 13+)"| WallModeration["Upload ke Server -> Status Pending Review -> Publish jika Lolos"]
    SubmitWall -->|"Tidak"| Done(["Selesai"])
    WallModeration --> Done
    ModalVideo --> Done
```

---

## 2. Web Design Flow (Arsitektur UI/UX & Alur Desain Antar-Halaman)

### A. Diagram Alur Desain Layar & State UI

```mermaid
flowchart LR
    subgraph Shell ["Global App Shell (Semua Halaman)"]
        Navbar["Sticky Header: Logo | Tema Photo Booth (Dropdown) | Templat | Ambil Foto | Edit | Pohon Natal | Foto Bareng | Bahasa (13 Bahasa)"]
        SocialFloat["Floating Left Share Bar: WhatsApp | Facebook | X | Pinterest | Copy Link"]
        Footer["Footer: Alternatif Picapica | Blog (18 Artikel) | Cara Pakai | Tentang | Kontak | Privasi | Ketentuan | 13 Locale Links"]
    end

    subgraph Screen1 ["1. Landing & Discovery"]
        S_Home["/id (Hero CTA, 20 Sample Strip, 14 Carousel Gaya)"]
        S_Templates["/id/templates (138 Kartu Templat + 14 Anchor Kategori)"]
        S_Theme["/id/<theme-slug> (14 Landing Page Tema Khusus)"]
    end

    subgraph Screen2 ["2. /id/capture (2-Column Studio)"]
        direction TB
        C_Stage["Kolom Kiri: Stage Kamera + Overlay Toggle (Foto | GIF) + Label Template"]
        C_Panel["Kolom Kanan: 7 Ikon Tata Letak -> Grid Thumbnail Slot -> Toggle Timer (Langsung | 3 detik) -> CTA (Ambil Foto / Unggah Foto) -> Banner LDR"]
        C_StateInspect["State Inspeksi Slot: Stage Kiri Tampilkan Foto N, Panel Kanan Tampilkan (Ambil Ulang | Ganti Unggahan | Batal)"]
        C_StateDone["State Slot Penuh: Tombol Capture Diganti (Lanjut | Ulangi)"]
    end

    subgraph Screen3 ["3. /id/together (Split LDR Booth)"]
        T_Lobby["Lobby: CTA Mulai Photobooth + Input Kode 6 Huruf"]
        T_Room["Split Frame: Kiri (Kamu) | Kanan (Teman) + Sidebar Salin Link Undangan & Kode"]
    end

    subgraph Screen4 ["4. /id/customize (2-Column Editor)"]
        direction TB
        E_Preview["Kolom Kiri (Sticky): Live Strip Canvas (Skala 50%-72%) + Tombol Perbesar Pratinjau"]
        E_Controls["Kolom Kanan: 14 Tab Template + 13 Warna + 7 Pola + 15 Filter + 33 Stiker + Teks Bawah + Tombol Unduh/Video/Share"]
        E_Modals["Overlay Modals: 1. Zoom Preview | 2. Atur Stiker | 3. Render Video | 4. Bagikan ke Teman | 5. Kartu Pohon Natal & LDR"]
    end

    S_Home -->|"Klik Mulai / Sample Strip"| C_Stage
    S_Templates -->|"Klik Kartu Templat"| C_Stage
    S_Theme -->|"Klik CTA Tema"| C_Stage
    S_Home -->|"Klik Foto Bareng"| T_Lobby

    C_Panel -->|"Klik Thumbnail Terisi"| C_StateInspect
    C_StateInspect -->|"Batal / Selesai"| C_Panel
    C_Panel -->|"Semua Slot Terisi"| C_StateDone
    C_Panel -->|"Klik Banner LDR"| T_Lobby

    T_Lobby -->|"Buat / Gabung Ruang"| T_Room
    C_StateDone -->|"Klik Lanjut"| E_Preview
    T_Room -->|"4 Foto Selesai"| E_Preview

    E_Controls -->|"Klik Perbesar / Atur Stiker / Video / Share"| E_Modals
    E_Controls -->|"Klik Ambil Ulang Foto"| C_Stage
```

### B. Ringkasan Komponen & State Desain per Tahap

| Tahap / Halaman | Layout Utama | Elemen UI Kunci | Perilaku & State UX |
| :--- | :--- | :--- | :--- |
| **Langkah 1–2: `/id/capture`** | **2 Kolom Desktop** (Kiri: Stage Kamera, Kanan: Panel Kontrol) | - Header stage: `"Ambil Foto"` & `"Template: <Nama>"`<br>- Overlay kanan-atas kamera: `Mode foto` (`Foto` \| `GIF`)<br>- `Tata letak`: 7 ikon (`1×2`, `1×3`, `1×4`, `2×2`, `2×3`, `3×3`, `1×1`)<br>- Grid slot progres (`Foto 1 / 4`, tombol `Kosong`)<br>- Timer: `Langsung` \| `3 detik`<br>- CTA: `"Ambil foto X / N"` (pink pill) & `"Unggah foto"` | - Memilih `GIF` otomatis mengubah layout default ke `1×1`.<br>- Mengklik slot yang sudah terisi masuk ke **Mode Inspeksi Slot** (stage kiri menampilkan foto statis slot tersebut; sidebar menampilkan `Ambil ulang foto ini`, `Ganti dengan unggahan`, `Batal`).<br>- Saat semua slot terisi, tombol capture diganti **`Lanjut`** dan **`Ulangi`**.<br>- Tidak ada tombol mirror atau screen-flash di panel kontrol. |
| **Kolaborasi: `/id/together`** | **Lobby** -> **Split-Screen Booth** | - Lobby: CTA `"Mulai photobooth"`, panduan 3 langkah, form `"Kode 6 huruf"` + `"Gabung"`<br>- Room: Frame kiri `"Kamu"` \| kanan `"Teman"` (`"Menunggu temanmu…"`), sidebar link undangan & kode 6 huruf (mis. `JWZQAR`), tombol `"Ganti kamera"` & `"Keluar"` | - Host membuat URL `?room=<CODE>&templateId=<slug>`.<br>- Tamu yang membuka link langsung melihat halaman undangan `"Kamu diundang ke photobooth"` dengan tombol `"Gabung dengan kamera"`.<br>- Mengalirkan video live via WebRTC P2P (atau server relay sementara tanpa penyimpanan permanen). |
| **Langkah 3: `/id/customize`** | **2 Kolom Desktop** (Kiri: Sticky Preview, Kanan: Editor) | - Subheader: `"LANGKAH 3 · EDIT DAN UNDUH STRIP FOTOMU"`<br>- Preview skala `50%` (`1×4`) / `72%` (`1×1`) + tombol `"Perbesar pratinjau"`<br>- 6 bagian editor: **Template** (14 tab + `<select>`), **Warna Latar** (13 swatch), **Pola Latar** (7 pil), **Filter** (15 pil), **Stiker** (33 tombol + `Atur stiker`, `Batalkan stiker`, `Hapus semua`), **Teks Bawah** (`photobooth-online.com`)<br>- Aksi: `Unduh Strip Foto` / `GIF`, `Unduh sebagai Video NEW`, `Bagikan ke Teman`, `← Ambil ulang foto`, `Mulai lagi` | - Mengganti template langsung mengubah pratinjau foto pengguna dan memperbarui query `?templateId=`.<br>- Saat stiker dipilih, teks bantuan berubah menjadi `"Stiker terpilih: ketuk pratinjau untuk menempatkan."`<br>- Tombol manajemen stiker aktif setelah ≥1 stiker ditempel.<br>- Setelah klik unduh, muncul kartu opsional **Pohon Natal** (usia 13+) dan kartu ajakan **Foto Bareng LDR**. |

---

## 3. Entity Relationship Diagram (ERD)

Struktur data berikut disusun berdasarkan entitas UI aktual, kunci penyimpanan `localStorage` yang didokumentasikan secara eksplisit di halaman `/id/privacy`, sesi ephemeral WebRTC pada `/id/together`, serta fitur opsional pengiriman ke dinding publik (`/id/christmas-photo-booth`).

> **Catatan Arsitektur Data:** Tidak terdapat entitas `USER` atau `ACCOUNT` karena aplikasi berjalan tanpa registrasi/login.

```mermaid
erDiagram
    BROWSER_SESSION_STATE {
        string sessionKey PK "Client localStorage"
        string captureLayoutId FK "captureLayoutId"
        int captureTimerSeconds "0 atau 3"
        string selectedTemplateId FK "selectedTemplateId"
        string captureMode "photo | gif"
        json submittedWallStripIds "Daftar ID strip yang dikirim ke Wall"
    }

    CAPTURED_PHOTO_SLOT {
        int slotIndex PK "1..9"
        string sourceType "camera | upload | webrtc_split"
        text imageData "Data URI / frame GIF di localStorage"
        string status "empty | filled"
    }

    LAYOUT {
        string id PK "strip-2, strip-3, strip-4, grid-4, grid-6, grid-9, single-1"
        string label "1x2, 1x3, 1x4, 2x2, 2x3, 3x3, 1x1"
        int rows
        int cols
        int slotCount "1, 2, 3, 4, 6, atau 9"
    }

    TEMPLATE_THEME {
        string id PK "classic, halloween, film, christmas, y2k, dll."
        string name "Klasik, Halloween, Film, Natal, dll."
        string landingSlug "Opsional: rute halaman tema"
        int templateCount "Total 138 di 14 tema"
    }

    TEMPLATE {
        string id PK "mis. vintage-sepia, wedding-classic"
        string themeId FK
        string name
        string defaultBackgroundColor
        boolean hasSnowEffect "true untuk tema Natal"
        string frameGraphicOverlay
    }

    BACKGROUND_COLOR {
        string hexCode PK "13 pilihan warna (#ffffff .. #8a1220)"
    }

    BACKGROUND_PATTERN {
        string id PK "polos, titik, kotak, kisi, vertikal, diagonal, arsiran"
        string label
    }

    FILTER {
        string id PK "tanpa, sepia, hitam_putih, noir, dll."
        string label "15 preset filter"
    }

    STICKER {
        string id PK "hati, bintang, pita, labu, dll."
        string label "33 stiker"
        string assetIcon
    }

    CUSTOMIZED_STRIP {
        string stripTempId PK "Objek komposisi kanvas client-side"
        string layoutId FK
        string templateId FK
        string backgroundColorHex FK
        string backgroundPatternId FK
        string filterId FK
        string bottomText "Default: photobooth-online.com"
        string dateStamp "Tanggal otomatis, mis. Dec 19, 2026"
        string captureMode "photo | gif"
    }

    PLACED_STICKER {
        string id PK
        string stripTempId FK
        string stickerId FK
        float posX
        float posY
        float scale
        float rotationAngle
        int zIndex
    }

    EXPORT_ARTIFACT {
        string id PK
        string stripTempId FK
        string format "png | gif | video"
        string aspectPreset "full_strip | ig_story_9_16 | ig_post_4_5 | tiktok_9_16"
        string filename "photobooth-templateId-timestamp.ext"
    }

    COLLABORATIVE_ROOM {
        string roomCode PK "6 huruf kapital, mis. JWZQAR"
        string templateId FK
        string inviteUrl
        string hostPeerStatus
        string guestPeerStatus
        string transportMode "webrtc_p2p | server_relay_ephemeral"
        string countdownState
    }

    PHOTO_WALL_SUBMISSION {
        string submissionId PK
        string templateId FK
        string layoutId FK
        string stripImageFull
        string stripThumbnail
        string nicknameOrInstagram "Opsional"
        string languageCode "mis. id"
        string countryCode
        string ipAddressHash "Hash satu arah anti-spam"
        string reviewStatus "pending | approved | rejected_deleted"
        datetime createdAt
    }

    BROWSER_SESSION_STATE ||--|{ CAPTURED_PHOTO_SLOT : "menyimpan 1..9"
    BROWSER_SESSION_STATE }o--|| LAYOUT : "memakai (captureLayoutId)"
    BROWSER_SESSION_STATE }o--|| TEMPLATE : "memilih (selectedTemplateId)"

    TEMPLATE_THEME ||--|{ TEMPLATE : "mengelompokkan (14 -> 138)"

    CUSTOMIZED_STRIP }o--|| LAYOUT : "menggunakan"
    CUSTOMIZED_STRIP }o--|| TEMPLATE : "menggunakan"
    CUSTOMIZED_STRIP }o--|| BACKGROUND_COLOR : "memakai warna"
    CUSTOMIZED_STRIP }o--|| BACKGROUND_PATTERN : "memakai pola"
    CUSTOMIZED_STRIP }o--|| FILTER : "menerapkan"

    CUSTOMIZED_STRIP ||--o{ PLACED_STICKER : "memiliki 0..N"
    PLACED_STICKER }o--|| STICKER : "mereferensikan"

    CUSTOMIZED_STRIP ||--o{ EXPORT_ARTIFACT : "menghasilkan (client-side)"
    CUSTOMIZED_STRIP ||--o| PHOTO_WALL_SUBMISSION : "dikirim opt-in ke"

    COLLABORATIVE_ROOM }o--|| TEMPLATE : "memakai tema"
    COLLABORATIVE_ROOM ||--o{ CAPTURED_PHOTO_SLOT : "menghasilkan 4 slot split"
```

---

## 4. Web Maps / Sitemap (Peta Situs Lengkap)

### A. Diagram Peta Situs & Navigasi Hierarkis

```mermaid
flowchart TD
    Root["photobooth-online.com (13 Prefix Bahasa)"] --> Locale["Contoh Aktif: /id (Bahasa Indonesia)"]
    Root -.-> OtherLocales["12 Locale Lain: / (EN), /zh, /zh-TW, /jp, /ko, /th, /vi, /ms, /fil, /hi-IN, /fr, /de"]

    Locale --> Home["/id (Beranda)"]
    Locale --> CoreApp["Aplikasi Inti (Booth Flow)"]
    Locale --> Themes["14 Halaman Tema (Dropdown: Tema Photo Booth)"]
    Locale --> ContentLegal["Konten, Panduan & Legal (Footer)"]

    subgraph Core_Routes ["Rute Aplikasi Inti"]
        CoreApp --> Capture["/id/capture (?templateId, ?layout, ?mode=gif)"]
        CoreApp --> Customize["/id/customize (?templateId)"]
        CoreApp --> Templates["/id/templates (138 Templat, 14 Anchor #kategori)"]
        CoreApp --> LDRLanding["/id/long-distance-photo-booth (#how-it-works)"]
        CoreApp --> Together["/id/together (?room=XXXXXX, ?templateId)"]
    end

    subgraph Theme_Routes ["14 Halaman Tema"]
        Themes --> StyleGroup["Grup Gaya (9 Halaman)"]
        Themes --> EventGroup["Grup Acara & Perayaan (5 Halaman)"]

        StyleGroup --> T1["/id/polaroid-maker"]
        StyleGroup --> T2["/id/film-strip-maker"]
        StyleGroup --> T3["/id/life4cutsusa-online"]
        StyleGroup --> T4["/id/black-and-white-photo-booth"]
        StyleGroup --> T5["/id/cute-photo-booth"]
        StyleGroup --> T6["/id/y2k-photo-booth"]
        StyleGroup --> T7["/id/instagram-story-photo-strips"]
        StyleGroup --> T8["/id/barbie-photo-booth"]
        StyleGroup --> T9["/id/photo-booth-iphone"]

        EventGroup --> T10["/id/christmas-photo-booth (HOT + Pohon Natal 2026)"]
        EventGroup --> T11["/id/birthday-photo-booth"]
        EventGroup --> T12["/id/wedding-photo-booth"]
        EventGroup --> T13["/id/graduation-photo-booth"]
        EventGroup --> T14["/id/halloween-photo-booth"]
    end

    subgraph Footer_Routes ["Footer: Informasi, Blog & Legal"]
        ContentLegal --> Pica["/id/picapica-alternative"]
        ContentLegal --> Blog["/id/blog (18 Artikel)"]
        ContentLegal --> HowTo["/id/blog/how-to-use-photobooth-online (Cara Pakai)"]
        ContentLegal --> About["/id/about"]
        ContentLegal --> Contact["/id/contact"]
        ContentLegal --> Privacy["/id/privacy"]
        ContentLegal --> Terms["/id/terms"]
    end

    Capture -->|"Lanjut"| Customize
    Capture -->|"Foto bareng"| Together
    LDRLanding -->|"Buka Booth"| Together
    Templates -->|"Pilih kartu"| Capture
    Customize -->|"Ambil ulang"| Capture
    Customize -->|"Gantung strip / Pohon Natal"| T10
```

### B. Inventaris Rute Lengkap & Parameter URL

#### 1. Rute Aplikasi Inti & Parameter Query
| Rute | Nama di Navigasi | Fungsi Utama | Query / Anchor Parameters |
| :--- | :--- | :--- | :--- |
| `/id` | Logo / Beranda | Landing page, hero CTA, 20 sample strip, carousel 14 gaya | — |
| `/id/capture` | `Ambil Foto` | Studio pengambilan/unggah foto & GIF (Langkah 1–2) | `?templateId=<slug>`, `?layout=<strip-2\|strip-3\|strip-4\|grid-4\|grid-6\|grid-9\|single-1>`, `?mode=gif` |
| `/id/customize` | `Edit` | Studio edit template, warna, pola, filter, stiker, teks & ekspor (Langkah 3) | `?templateId=<slug>` |
| `/id/templates` | `Templat` | Galeri seluruh **138 templat** dalam 14 kategori | `#christmas`, `#classic`, `#polaroid`, `#film`, `#korean-4-cut`, `#black-and-white`, `#cute`, `#y2k`, `#instagram-story`, `#pink`, `#birthday`, `#wedding`, `#graduation`, `#halloween` |
| `/id/long-distance-photo-booth` | `Foto Bareng NEW` | Landing page penjelasan photobooth jarak jauh (LDR) | `#how-it-works` |
| `/id/together` | *(dari CTA Foto Bareng)* | Aplikasi booth kolaboratif real-time 2 perangkat via WebRTC | `?room=<6-char-code>`, `?templateId=<slug>` |

#### 2. Rute Tema Photo Booth (Dropdown Header: 14 Halaman)
- **Grup GAYA:**
  - `/id/polaroid-maker` — Pembuat Polaroid (22 templat)
  - `/id/film-strip-maker` — Pembuat Strip Film (15 templat)
  - `/id/life4cutsusa-online` — Photo Booth 4 Potret Korea (9 templat)
  - `/id/black-and-white-photo-booth` — Photo Booth Hitam Putih (4 templat)
  - `/id/cute-photo-booth` — Photo Booth Lucu (16 templat)
  - `/id/y2k-photo-booth` — Photo Booth Y2K (8 templat)
  - `/id/instagram-story-photo-strips` — Strip Foto Instagram Story (7 templat)
  - `/id/barbie-photo-booth` — Photo Booth Barbie Pink (4 templat)
  - `/id/photo-booth-iphone` — Photo Booth untuk iPhone
- **Grup ACARA & PERAYAAN:**
  - `/id/christmas-photo-booth` — Photo Booth Natal + Galeri Komunitas **🎄 Pohon Natal Kita · 2026** (12 templat GIF/salju)
  - `/id/birthday-photo-booth` — Photo Booth Ulang Tahun (8 templat)
  - `/id/wedding-photo-booth` — Photo Booth Pernikahan (8 templat)
  - `/id/graduation-photo-booth` — Photo Booth Wisuda (4 templat)
  - `/id/halloween-photo-booth` — Photo Booth Halloween (17 templat)

#### 3. Rute Blog, Informasi & Legal (Footer)
- **Navigasi Footer:**
  - `/id/picapica-alternative` — Alternatif Picapica
  - `/id/blog` — Indeks Blog (18 artikel: `photo-booth-ideas`, `photo-booth-frame`, `photo-booth-guest-book`, `what-is-a-photo-strip`, `diy-photo-booth`, `photo-booth-backdrop-ideas`, `photo-booth-rental-cost`, `photo-booth-poses`, `photo-booth-props`, `virtual-photo-booth-software`, `film-strip-photo-frame`, `photo-booth-templates`, `photo-strip-save-the-date`, `360-photo-booth`, `how-to-use-photobooth-online`, `spotlight-photo-booth`, `glam-photo-booth`, `virtual-photo-booth`)
  - `/id/blog/how-to-use-photobooth-online` — Cara Pakai
- **Legal & Info:**
  - `/id/about` — Tentang
  - `/id/contact` — Kontak
  - `/id/privacy` — Kebijakan Privasi
  - `/id/terms` — Ketentuan Penggunaan

#### 4. Peta Lokalisasi Bahasa (13 Prefix)
Setiap rute subhalaman mempertahankan path-nya di bawah 13 prefix bahasa:
- `/` (English — tanpa prefix), `/zh` (简体中文), `/zh-TW` (繁體中文), `/jp` (日本語), `/ko` (한국어), `/th` (ไทย), `/vi` (Tiếng Việt), `/id` (Bahasa Indonesia), `/ms` (Bahasa Melayu), `/fil` (Filipino), `/hi-IN` (हिन्दी), `/fr` (Français), `/de` (Deutsch).

#### 5. Surface Overlay / Modal (Tanpa URL Terpisah)
1. **Floating Social Share Bar** (semua halaman): WhatsApp, Facebook, X, Pinterest, Salin Tautan.
2. **Modal Perbesar Pratinjau** (`/id/customize`).
3. **Modal Atur Stiker** (`/id/customize` — Putar, Ubah ukuran, Geser, Atur ulang sudut, Hapus).
4. **Modal Unduh sebagai Video** (`/id/customize` — Progress rendering video client-side).
5. **Modal Bagikan Strip Fotomu** (`/id/customize` — Toggle Foto/Video, preset IG Story 9:16, IG Post 4:5, TikTok 9:16, Social Links, Pohon Natal).
6. **Kartu Pasca-Unduh Sidebar** (`/id/customize` — Pengiriman strip ke Pohon Natal & ajakan LDR `/id/together`).
