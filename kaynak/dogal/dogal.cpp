// Soru Anlatıcı "Doğal ses" yardımcısı. VoxCPM2'yi yükler, girişten satır satır iş alır, sesi çıkışa yazar.
// Ağ bağlantısı açmaz, dosya yazmaz. Kullanım: dogal <BaseLM.gguf> <Acoustic.gguf> [--cpu] [--en-az MB]
// Giriş satırı: id \t referans.wav \t tohum \t adım \t metin
// Çıkış: "HAZIR aygıt" | "YOK neden" | "SES id hız bayt\n"+16 bit PCM | "HATA id neden"
#include "voxcpm2_runtime.h"
#include "ggml-backend.h"
#include "log.h"
#include "kucult.h"
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <iostream>
#include <iterator>
#include <map>
#include <thread>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
static bool wav_oku(const std::string & yol, std::vector<float> & pcm, int & hz) {
    std::ifstream f(yol, std::ios::binary);
    std::vector<unsigned char> b((std::istreambuf_iterator<char>(f)), {});
    if (b.size() < 46 || memcmp(b.data(), "RIFF", 4) || memcmp(b.data() + 12, "fmt ", 4) || memcmp(b.data() + 36, "data", 4) || b[22] != 1 || b[34] != 16) return false;
    hz = b[24] | b[25] << 8 | b[26] << 16;
    for (size_t i = 44; i + 1 < b.size(); i += 2) pcm.push_back((int16_t) (b[i] | b[i + 1] << 8) / 32768.f);
    return true;
}
int main(int c, char ** v) {
#ifdef _WIN32
    _setmode(_fileno(stdout), _O_BINARY); _setmode(_fileno(stdin), _O_BINARY);
#endif
    if (c < 3) return 2;
    bool cpu = false; long enaz = 0;
    for (int i = 3; i < c; i++) { if (!strcmp(v[i], "--cpu")) cpu = true; if (!strcmp(v[i], "--en-az") && i + 1 < c) enaz = atol(v[++i]); }
    common_log_pause(common_log_main());
    llama_log_set([](ggml_log_level, const char *, void *) {}, nullptr);
    ggml_backend_load_all();
    if (!strcmp(v[1], "--kucult") && c > 5) {  // --kucult giriş çıkış tür dit-türü
        auto tur = [](const char * x) { return !strcmp(x, "q4") ? GGML_TYPE_Q4_K : !strcmp(x, "q5") ? GGML_TYPE_Q5_K : !strcmp(x, "q40") ? GGML_TYPE_Q4_0 : GGML_TYPE_Q8_0; };
        const int k = kucult(v[2], v[3], tur(v[4]), tur(v[5]), c > 6); printf(k ? "YOK kucult %d\n" : "TAMAM %d\n", k); fflush(stdout); std::_Exit(k);
    }
    if (!strcmp(v[1], "--bak")) {  // yalnızca ekran kartına bakar
        ggml_backend_dev_t d = ggml_backend_dev_by_type(GGML_BACKEND_DEVICE_TYPE_GPU);
        if (!d) printf("YOK kart\n");
        else { size_t b = 0, t = 0; ggml_backend_dev_memory(d, &b, &t); printf("KART %ld %ld %s\n", (long) (b >> 20), (long) (t >> 20), ggml_backend_dev_description(d)); }
        fflush(stdout); std::_Exit(0);
    }
    std::string ad = "CPU";
    if (!cpu) {
        ggml_backend_dev_t d = ggml_backend_dev_by_type(GGML_BACKEND_DEVICE_TYPE_GPU);
        if (!d) { printf("YOK kart\n"); fflush(stdout); std::_Exit(3); }
        size_t bos = 0, top = 0; ggml_backend_dev_memory(d, &bos, &top);
        if ((long) (bos >> 20) < enaz) { printf("YOK bellek %ld %ld\n", (long) (bos >> 20), (long) (top >> 20)); fflush(stdout); std::_Exit(4); }
        ad = ggml_backend_dev_description(d);
    }
    VoxCPM2Runtime r;
    if (!r.init(v[1], v[2], cpu ? 0 : -1, !cpu)) { printf("YOK model %s\n", r.last_error().c_str()); fflush(stdout); std::_Exit(5); }
    r.set_n_threads(std::clamp((int) std::thread::hardware_concurrency() / (cpu ? 1 : 2), 1, 8));
    printf("HAZIR %s\n", ad.c_str()); fflush(stdout);
    std::map<std::string, std::pair<std::vector<float>, int>> R;
    std::string s;
    while (std::getline(std::cin, s)) {
        if (!s.empty() && s.back() == '\r') s.pop_back();
        std::vector<std::string> p; size_t a = 0;
        while (p.size() < 4) { size_t b = s.find('\t', a); if (b == std::string::npos) break; p.push_back(s.substr(a, b - a)); a = b + 1; }
        if (p.size() < 4) continue;
        const std::string m = s.substr(a);
        if (p[1] == "?") { printf("BOL"); for (int32_t t : r.tokenize_text(m)) printf(" %d", t); printf("\n"); fflush(stdout); continue; }
        VoxCPM2GenerateParams q; q.seed = (uint32_t) strtoul(p[2].c_str(), nullptr, 10); q.inference_timesteps = std::clamp(atoi(p[3].c_str()), 4, 20);
        if (const char * e = strchr(p[3].c_str(), '/')) q.rehber_adim = atoi(e + 1);
        q.max_steps = std::min(400, 24 + (int) (m.size() * 0.9));
        std::vector<float> w; std::string h;
        try {
            if (p[1] == "-") w = r.generate(m, q);
            else {
                auto it = R.find(p[1]);
                if (it == R.end()) { std::vector<float> x; int hz = 0; if (!wav_oku(p[1], x, hz)) h = "referans"; else it = R.emplace(p[1], std::make_pair(std::move(x), hz)).first; }
                if (h.empty()) { q.reference_sample_rate = it->second.second; w = r.generate_with_clone(m, it->second.first, q); }
            }
            if (w.empty() && h.empty()) h = r.last_error();
        } catch (const std::exception & e) { h = e.what(); }
        if (getenv("DOGAL_SURE")) fprintf(stderr, "SURE toplam-dit %.2f lm %.2f res %.2f\n", r.sure_dit, r.sure_lm, r.sure_res), r.sure_dit = r.sure_lm = r.sure_res = 0;
        if (w.empty()) { std::replace(h.begin(), h.end(), '\n', ' '); printf("HATA %s %s\n", p[0].c_str(), h.c_str()); fflush(stdout); continue; }
        std::vector<int16_t> o(w.size());
        for (size_t i = 0; i < w.size(); i++) o[i] = (int16_t) (std::clamp(w[i], -1.f, 1.f) * 32767);
        printf("SES %s %d %zu\n", p[0].c_str(), r.sample_rate(), o.size() * 2);
        fwrite(o.data(), 2, o.size(), stdout); fflush(stdout);
    }
    std::_Exit(0);
}
