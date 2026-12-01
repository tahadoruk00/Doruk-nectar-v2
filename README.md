<div align="center">
  <img src="public/doruk.svg" width="112" alt="Doruk logo" />
  <h1>Doruk</h1>
  <p><strong>Windows için kişisel notch ve dock arayüzü.<br />A personal notch and dock interface for Windows.</strong></p>

  [Kurulum](#kurulum--installation) · [Özellikler](#özellikler--features) · [Geliştirme](#geliştirme--development) · [Katkı](CONTRIBUTING.md) · [Güvenlik](SECURITY.md)
</div>

## Türkçe

Doruk, Windows masaüstünü daha kişisel ve düzenli hale getirmeyi amaçlayan açık kaynaklı bir arayüz uygulamasıdır. Ekranın üstündeki **notch**, hızlı durum ve medya kontrollerini; alttaki **dock** ise açık ve sabitlenmiş uygulamaları tek bir yerde toplar.

### Özellikler

- Notch içinde saat, medya denetimleri, takvim, sayaç ve hızlı durum alanları
- Windows görev çubuğuyla çalışan uygulama dock'u
- Birden fazla monitör, görünürlük modları ve özelleştirilebilir görünüm
- Yerel ayarlar; kişisel veri takibi veya haricî hesap zorunluluğu yoktur
- Türkçe ve İngilizce başta olmak üzere uygulama içi dil desteği

### Kurulum

Henüz resmi bir Doruk sürümü yayımlanmadı. Şimdilik kaynak koddan çalıştırabilirsiniz:

```powershell
git clone https://github.com/tahadoruk00/Doruk-nectar-v2.git Doruk
cd Doruk
bun install
bun run tauri dev
```

Windows için [Rust](https://rustup.rs/), [Bun](https://bun.sh/) ve Tauri'nin gerektirdiği C++ derleme araçları gerekir. Uygulamayı kapatmak için tepsi menüsündeki **Doruk'u Kapat** seçeneğini kullanın; görev çubuğu normal haline döner.

### Geliştirme

- Notch ve dock davranışları: `src/`
- Windows/Tauri katmanı: `src-tauri/`
- Uygulama simgeleri: `public/` ve `src-tauri/icons/`
- Ayarların teknik açıklaması: [SETTINGS.md](SETTINGS.md)

Hata veya fikir bildirmek için [Issues](https://github.com/tahadoruk00/Doruk-nectar-v2/issues) bölümünü kullanabilirsiniz. Katkı kuralları [CONTRIBUTING.md](CONTRIBUTING.md) dosyasındadır.

## English

Doruk is an open-source desktop interface for making Windows feel more personal and organized. The top **notch** provides quick status and media controls, while the bottom **dock** brings open and pinned apps together.

### Features

- Clock, media controls, calendar, timer, and quick status in the notch
- An application dock that works with the Windows taskbar
- Multi-monitor support, visibility modes, and customizable appearance
- Local settings with no required account or personal-data tracking
- In-app language support, including Turkish and English

### Installation

There is no official Doruk release yet. For now, run it from source:

```powershell
git clone https://github.com/tahadoruk00/Doruk-nectar-v2.git Doruk
cd Doruk
bun install
bun run tauri dev
```

On Windows you need [Rust](https://rustup.rs/), [Bun](https://bun.sh/), and the C++ build tools required by Tauri. To exit, use **Quit Doruk** from the tray menu; the Windows taskbar returns to its normal state.

### Development

- Notch and dock behavior: `src/`
- Windows/Tauri layer: `src-tauri/`
- App icons: `public/` and `src-tauri/icons/`
- Technical settings reference: [SETTINGS.md](SETTINGS.md)

Use [Issues](https://github.com/tahadoruk00/Doruk-nectar-v2/issues) for bugs and ideas. Contribution guidance is in [CONTRIBUTING.md](CONTRIBUTING.md).

## Köken, lisans ve krediler / Origin, license, and credits

Doruk, [Nectar](https://github.com/kua8/Nectar) kaynak kodu üzerinden başlatılmış bağımsız bir kişisel uyarlamadır; Nectar da [Bloom](https://github.com/SehajveerSingh2005/bloom) projesinden köken alır. Doruk, bu projelerin resmî bir ürünü veya bağlı kuruluşu değildir.

Doruk kaynak kodu [GPLv3](LICENSE) lisansı altındadır. Kaynak proje ve katkıda bulunanlara dair ayrıntılı atıf için [CREDITS.md](CREDITS.md) dosyasına bakın.
