# Doruk'a katkı / Contributing to Doruk

## Türkçe

Hata bildirimleri, fikirler, çeviri düzeltmeleri ve odaklı pull request'ler memnuniyetle karşılanır.

1. Hata veya özellik isteği için önce [Issues](https://github.com/tahadoruk00/Doruk-nectar-v2/issues) bölümünde benzer bir kayıt olup olmadığını kontrol edin.
2. Büyük bir özellik öncesinde önce issue açın; küçük hata ve dokümantasyon düzeltmeleri doğrudan pull request olabilir.
3. Her pull request tek bir konuya odaklansın; neyi ve neden değiştirdiğini, hangi Windows/monitör düzeninde denediğini yazın.
4. Yeni ya da değişen kullanıcı ayarlarını [SETTINGS.md](SETTINGS.md) belgesine ekleyin. Mevcut `nectar-*` ayar anahtarları geriye dönük uyumluluk nedeniyle korunmaktadır.
5. Üretilmiş dosyaları, derleme çıktısını veya kişisel ayarları göndermeyin.

Geliştirme ortamı:

```powershell
git clone https://github.com/tahadoruk00/Doruk-nectar-v2.git Doruk
cd Doruk
bun install
bun run tauri dev
```

## English

Bug reports, ideas, translation fixes, and focused pull requests are welcome.

1. For a bug or feature request, first check [Issues](https://github.com/tahadoruk00/Doruk-nectar-v2/issues) for an existing report.
2. Open an issue before starting a large feature; small bug and documentation fixes can go directly to a pull request.
3. Keep each pull request focused. Explain what changed, why, and the Windows/monitor setup you used for testing.
4. Document new or changed user settings in [SETTINGS.md](SETTINGS.md). Existing `nectar-*` setting keys remain for backwards compatibility.
5. Do not commit generated files, build output, or personal settings.

Development setup:

```powershell
git clone https://github.com/tahadoruk00/Doruk-nectar-v2.git Doruk
cd Doruk
bun install
bun run tauri dev
```

## Lisans / License

Katkı göndererek katkınızın [GPLv3](LICENSE) altında yayımlanmasını kabul etmiş olursunuz. By contributing, you agree to license your contribution under [GPLv3](LICENSE).
