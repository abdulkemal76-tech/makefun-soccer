# Final RT 04: Turnamen Kampung

[![make.fun bounty](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/abdulkemal76-tech/makefun-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/abdulkemal76-tech/makefun-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Game sepak bola jalanan di lapangan tanah berdebu kampung saat senja — entri lomba
[make.fun "Make the best soccer game"](https://make.fun/bounty/best-soccer-game-20261207-1600).

RT 04 melawan RT 05 di final turnamen 17 Agustusan: gawang dari sandal jepit, bola
memantul aneh di tanah tak rata, dan satu kampung menonton dari kursi plastik —
jemuran di pinggir lapangan, warung es teh, dan anak-anak yang mengejar bola saat
keluar lapangan.

## Cara main

Buka `game/index.html` di desktop Chrome (semua file lokal, tanpa internet).

- **WASD / panah** — gerak
- **Spasi / klik** — oper
- **Shift** — tembak
- **X** — tackle
- **C** — tendangan pisang (saat semangat kampung penuh)
- **L** — sprint
- **M** — musik
- **Enter** — mulai / main lagi

## Sistem

- **Stamina:** sprint dan tackle keras menguras stamina; pemain lelah larinya lambat
  dan tendangannya bisa meleset.
- **Semangat kampung:** operan bersih beruntun membangun momentum tim — momentum
  tinggi menambah power tembakan dan membuka tendangan pisang.
- **Hujan:** di tengah pertandingan hujan turun, lapangan jadi licin dan bola
  meluncur lebih jauh.

Pertandingan 90 menit (2 babak), berakhir dengan layar full-time dan statistik.

## Entri make.fun

`main.ts` di root menyalin `game/` dan `screenshots/` ke `/output` dan menulis
`/output/dossier.json` dengan `vendor/makefun-game.ts`. Jalankan lokal dengan:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Lisensi: MIT.
