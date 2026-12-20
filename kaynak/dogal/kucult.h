// Ses bölümünün (Acoustic) büyük matrislerini küçültür. VAE, projeksiyon ve küçük tensörlere dokunmaz.
#pragma once
#include "ggml.h"
#include "gguf.h"
#include <algorithm>
#include <cstdio>
#include <cstring>
#include <string>
#include <vector>
#include <thread>
static int kucult(const char * giris, const char * cikis, ggml_type hedef, ggml_type dit, bool vae32) {
    ggml_context * c = nullptr; gguf_init_params p = { false, &c };
    gguf_context * g = gguf_init_from_file(giris, p); if (!g) return 2;
    gguf_context * o = gguf_init_empty(); gguf_set_kv(o, g);
    std::vector<std::vector<uint8_t>> tut;
    const int64_t n = gguf_get_n_tensors(g); tut.reserve(n);
    for (int64_t i = 0; i < n; i++) {
        const std::string ad = gguf_get_tensor_name(g, i); ggml_tensor * t = ggml_get_tensor(c, ad.c_str());
        const bool lokal = ad.rfind("locdit", 0) == 0, al = lokal || ad.rfind("residual_lm", 0) == 0 || ad.rfind("locenc", 0) == 0;
        const ggml_type h = lokal ? dit : hedef;
        if (vae32 && t->type == GGML_TYPE_F16 && ad.rfind("audio_vae.decoder", 0) == 0 && ggml_n_dims(t) >= 2 && ggml_nelements(t) > 60000 && t->ne[1] > 1) {  // işlemcide F32 daha hızlı
            tut.emplace_back(ggml_nelements(t) * 4); ggml_fp16_to_fp32_row((const ggml_fp16_t *) t->data, (float *) tut.back().data(), ggml_nelements(t));
            gguf_add_tensor(o, t); gguf_set_tensor_type(o, ad.c_str(), GGML_TYPE_F32); gguf_set_tensor_data(o, ad.c_str(), tut.back().data()); continue;
        }
        if (!al || ggml_n_dims(t) != 2 || ggml_nelements(t) < 262144 || t->ne[0] % ggml_blck_size(h) || (t->type != GGML_TYPE_F16 && t->type != GGML_TYPE_F32)) { gguf_add_tensor(o, t); continue; }
        std::vector<float> f(ggml_nelements(t));
        if (t->type == GGML_TYPE_F16) ggml_fp16_to_fp32_row((const ggml_fp16_t *) t->data, f.data(), (int64_t) f.size()); else memcpy(f.data(), t->data, f.size() * 4);
        tut.emplace_back(ggml_row_size(h, t->ne[0]) * t->ne[1]);
        const int is = std::max(1u, std::min(8u, std::thread::hardware_concurrency())); std::vector<std::thread> T; ggml_quantize_init(h);
        for (int k = 0; k < is; k++) T.emplace_back([&, k] { const int64_t a = t->ne[1] * k / is, b = t->ne[1] * (k + 1) / is; if (b > a) ggml_quantize_chunk(h, f.data(), tut.back().data(), a * t->ne[0], b - a, t->ne[0], nullptr); });
        for (auto & x : T) x.join();
        gguf_add_tensor(o, t); gguf_set_tensor_type(o, ad.c_str(), h); gguf_set_tensor_data(o, ad.c_str(), tut.back().data());
    }
    const bool ok = gguf_write_to_file(o, cikis, false);
    return ok ? 0 : 3;
}
