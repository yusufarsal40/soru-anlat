# Doğal ses motoru

`motor/dogal-win-x64-2.exe.bz2` dosyasının kaynağı. VoxCPM2 modelini ekran kartında (Vulkan) çalıştırır; ağ bağlantısı açmaz, dosya yazmaz.

- Taban: https://github.com/tc-mb/llama.cpp-omni, commit `d30f00feadb7ebce95bacd55b0d104e3ef501481` (MIT, `LICENSE-llama.cpp`).
- `duzeltmeler.patch`: kelime bölme düzeltmesi (GGUF'deki puanlar eşit olduğu için İngilizce kelimeler yanlış okunuyordu) ve MinGW derleme düzeltmeleri.
- Sürüm 2 hızlandırması: 32768 yerine 2048 parçalık bellek (yaklaşık 1,4 GB az), örnek ses bir kez işlenir, CFG yalnızca ilk adımlarda (`adım/CFG adımı`). 2 çekirdekli işlemcide 9,0 kat yerine 4,0 kat sürdü (hafif mod, 6/3).
- `kucult.h`: `--kucult giriş çıkış q8 q8`, Acoustic dosyasını kullanıcının bilgisayarında küçültür.
- `5/2` adım denendi ve elendi: 12 cümlenin 3'ü bozuldu. `6/3` ile yüksek mod arasında fark ölçülmedi.
- `dogal.cpp`, `dogal.rc`, `dogal.manifest`: yardımcı program. `tools/omni/voxcpm2/` içine konur.
- Derleme: MinGW-w64 (posix), CMake, glslc. `-DGGML_VULKAN=ON -DGGML_NATIVE=OFF -DGGML_AVX2=ON -DGGML_OPENMP=OFF -DBUILD_SHARED_LIBS=OFF -DLLAMA_OPENSSL=OFF`, hedef `dogal`.
- Model: https://huggingface.co/DennisHuang648/VoxCPM2-GGUF (VoxCPM2, OpenBMB, Apache 2.0). Adres ve sha256 `guncel/dogal.js` içinde sabittir.
- `guncel/dogal/*.wav`: modelin ürettiği yapay örnek sesler, gerçek kişi değildir.

Hafif mod dil modeli: https://huggingface.co/coolthor/VoxCPM2-Q4_K_M-GGUF (Q4_K-protected, Apache 2.0).

Motor değişirse yeni dosya adı (`-3`) ver, `guncel/dogal.js` içindeki adı, boyu ve özeti güncelle.

## Gürültü giderme
- `motor/dpdfnet2_48khz_hr.onnx`: DPDFNet2 48 kHz (Ceva, Apache 2.0, https://github.com/ceva-ip/DPDFNet), k2-fsa/sherpa-onnx yayınından. `guncel/temiz.js` programdaki sherpa-onnx ile çalıştırır, dozu 0,7.
- `guncel/dogal/*.wav` örnekleri aynı modelle temizlendi, 65 Hz altı kesildi, -20 dB'ye eşitlendi. Örnekteki gürültü üretilen sese aynen geçer; yeni örnek eklenirse önce temizle. `dogal2` (Nazlı) bu yüzden yeniden üretildi.
