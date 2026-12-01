# Güvenlik politikası / Security policy

## Türkçe

Güvenlik açığını herkese açık issue olarak paylaşmayın. GitHub'da bu depo için **Security** sekmesinden özel bir güvenlik bildirimi oluşturun veya depo sahibiyle doğrudan iletişime geçin.

Bildirimde mümkünse şunlar yer alsın:

- Açığın etkisi ve yeniden üretme adımları
- Küçük bir kanıt veya güvenli proof of concept
- Doruk ve Windows sürümü
- Birden çok monitör ya da kurulum biçimi önemliyse ilgili ayrıntı

Doruk yerel bir masaüstü uygulamasıdır. Kurucu, güncelleyici, dosya/bağlantı işleme, takvim kimlik bilgileri ve `%APPDATA%` altındaki ayar dosyaları öncelikli güvenlik alanlarıdır. Yalnızca cihazınıza veya Windows hesabınıza zaten tam erişimi olan bir saldırganı gerektiren sorunlar kapsam dışıdır.

## English

Do not report a security vulnerability in a public issue. Create a private security advisory from this repository's **Security** tab, or contact the repository owner directly.

Where possible, include:

- The impact and steps to reproduce
- A small, safe proof of concept
- Your Doruk and Windows versions
- Relevant multi-monitor or installation details

Doruk is a local desktop application. The installer, updater, file/link handling, calendar credentials, and settings files under `%APPDATA%` are priority security areas. Issues requiring an attacker who already has full access to your device or Windows account are out of scope.
