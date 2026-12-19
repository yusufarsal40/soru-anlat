# Doğal ses motoru

`motor/dogal-win-x64-1.exe.bz2` dosyasının kaynağı. VoxCPM2 modelini ekran kartında (Vulkan) çalıştırır; ağ bağlantısı açmaz, dosya yazmaz.

- Taban: https://github.com/tc-mb/llama.cpp-omni, commit `d30f00feadb7ebce95bacd55b0d104e3ef501481` (MIT, `LICENSE-llama.cpp`).
- `duzeltmeler.patch`: kelime bölme düzeltmesi (GGUF'deki puanlar eşit olduğu için İngilizce kelimeler yanlış okunuyordu) ve MinGW derleme düzeltmeleri.
- `dogal.cpp`, `dogal.rc`, `dogal.manifest`: yardımcı program. `tools/omni/voxcpm2/` içine konur.
- Derleme: MinGW-w64 (posix), CMake, glslc. `-DGGML_VULKAN=ON -DGGML_NATIVE=OFF -DGGML_AVX2=ON -DGGML_OPENMP=OFF -DBUILD_SHARED_LIBS=OFF -DLLAMA_OPENSSL=OFF`, hedef `dogal`.
- Model: https://huggingface.co/DennisHuang648/VoxCPM2-GGUF (VoxCPM2, OpenBMB, Apache 2.0). Adres ve sha256 `guncel/dogal.js` içinde sabittir.
- `guncel/dogal/*.wav`: modelin ürettiği yapay örnek sesler, gerçek kişi değildir.

Motor değişirse yeni dosya adı (`-2`) ver, `guncel/dogal.js` içindeki adı, boyu ve özeti güncelle.
