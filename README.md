# Soru Anlatıcı

Soru çözen ve konu anlatan, sesli ve çizimli ders programı (Windows, Mac; telefon ve tablet aynı Wi-Fi ağından bağlanır).

- `guncel/`: Programın otomatik indirdiği güncel kod. **Elle değiştirme**, deponun adını da değiştirme; güncellemeler durur.
- `kaynak/`: Başlatıcı ve kurulum dosyalarını üreten betikler.

Yeni sürüm: `guncel/` ayrı bir dalda değiştirilir, `python3 kaynak/yayinla.py 1.2.1 "Yenilik notu"` çalıştırılır. Ayrıntılar: `CLAUDE.md`. İstekler: `istekler.md`.

Ses: Supertonic 3 (Supertone; model lisansı pakette), Piper (Fahrettin, Fettah, LJSpeech), sherpa-onnx, eSpeak NG. Paket açma: seek-bzip (MIT). Matematik yazımı: KaTeX. Yazı tipleri: Figtree, Patrick Hand.

`guncel/ingilizce.txt`, hermitdave/FrequencyWords (OpenSubtitles 2018, CC BY-SA 4.0) sıklık listelerinden türetildi ve aynı lisansla paylaşılır.
