# Doruk ayarları / Doruk settings

## Türkçe

Doruk ayarlarının çoğu uygulamadaki **Ayarlar** penceresinden yapılır. Bu dosya, geliştirme ve sorun giderme sırasında kullanılan kısa teknik başvurudur.

| Alan | Ayarlanabilenler |
| --- | --- |
| Dock | Monitör, görünürlük modu, boyut, hizalama ve görünüm |
| Notch | Monitör, görünürlük modu, paneller, saat biçimi ve davranış |
| Genel | Dil, tema, ölçek ve başlangıç davranışı |
| Takvim | Görünür takvimler ve bağlantı tercihleri |

### Saat biçimi

Saat varsayılan olarak 24 saat biçimindedir. 12 saat biçimi yalnızca Ayarlar'dan seçildiğinde kullanılır. Teknik ayar anahtarı `doruk-time-format-24h` adını taşır; bu ad, önceki kullanıcı ayarlarıyla uyumluluk için henüz korunmaktadır.

### Yerel veriler

Ayarlar kullanıcının yerel uygulama verisi altında tutulur. İç kimlik ve eski ayar anahtarları geçiş sürecinde `com.tahadoruk00.doruk` ve `doruk-*` adlarını görebilir; bunlar kişisel veriyi başka bir hizmete göndermez.

## English

Most Doruk options are available in the in-app **Settings** window. This file is a short technical reference for development and troubleshooting.

| Area | Configurable items |
| --- | --- |
| Dock | Monitor, visibility mode, size, alignment, and appearance |
| Notch | Monitor, visibility mode, panels, clock format, and behavior |
| General | Language, theme, scale, and startup behavior |
| Calendar | Visible calendars and connection preferences |

### Clock format

The clock uses 24-hour time by default. It switches to 12-hour time only when selected in Settings. The technical key is named `doruk-time-format-24h`; the legacy name is currently retained for compatibility with existing user settings.

### Local data

Settings are stored in the user's local app-data area. During the transition, the internal identifier and legacy settings keys may still show `com.tahadoruk00.doruk` and `doruk-*`; they do not send personal data to another service.
