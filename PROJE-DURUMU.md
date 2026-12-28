# Hava Durumu Stüdyosu

- **Proje:** Hava Durumu Stüdyosu
- **Klasör (slug):** hava-studyo
- **Tür:** Tarayıcıda çalışan HTML/CSS/JS programı (Chrome veya Edge)
- **Güncel sürüm:** 1.15.0
- **Ana dosya:** index.html

## Amaç
Hava durumu kartlarını ayrı kanvaslarda hazırlayıp fade geçişli 1920x1080 MP4 üretmek.

## Kararlar ve varsayımlar
- Kanvas süresi giriş ve çıkış animasyonunu kapsar (varsayılan 9 sn). Fade 0,8 sn, süreye eklenmez.
- images/ dosyaları ada göre sırayla kanvaslara atanır. icons/ dosya adı hava durumunu belirler.
- index.html doğrudan açılınca klasör okunamaz; fotoğraflar js/gomulu/ üzerinden gelir.
- v1.6.1: Kullanıcının 13 fotoğrafı images/ ve js/gomulu/ içinde hazır gelir. Başka fotoğraf için "Proje klasörünü seç" kullanılır.
- v1.10.2: BASLAT.bat ve hazirla.ps1 kaldırıldı; program index.html ile açılır, medya js/gomulu/ içinde gömülü.
- Video jenerikle başlar (assets/z.mp4 Zazaki, assets/k.mp4 Kurmancî, kendi sesiyle); kanvaslarla birlikte assets/m.mp3 çalar, sonda 1,5 sn kısılır.
- Sistemde tek yazı tipi: Arial.

## Aşamalar
- [x] Aşama 1: Kontrol paneli, 10 kanvas, süre ve fade, arka plan, ikon videoları, 1080p MP4 (v1.0.0, 2026-12-25)
- [x] Aşama 2: Tek şehir (günlük tahmin) şablonu (v1.1.0, 2026-12-25)
- [x] Aşama 3: 13 kanvas (3 şehir + 10 bölge) ve Open-Meteo otomatik veri (v1.2.0, 2026-12-25)
- [x] Aşama 4: Zazaki ve Kurmancî, tek komutla iki video (v1.3.0, 2026-12-25)
- [x] Aşama 5: Metinleri Excel dışa/içe aktarma, dil seçimi önizleme altında (v1.4.0, 2026-12-25)
- [x] Aşama 6: Kullanıcının verdiği kanvas sırası, "Yurt Dışı" yerine "Ortadoğu" (v1.5.0, 2026-12-25)
- [x] Aşama 7: Fotoğrafların Windows'ta çift tıklamayla yüklenmesi (v1.6.0, 2026-12-25)
- [x] Düzeltme: Fotoğraflar programa gömülü, her kanvas kendi görselini gösteriyor (v1.6.1, 2026-12-25)
- [x] Ek: Kullanıcının 11 hareketli WebP ikonu eklendi ve hava durumlarıyla eşleştirildi (v1.7.0, 2026-12-25)
- [x] Ek: Excel'deki bölge ve şehir adları varsayılan yapıldı (v1.9.1, 2026-12-28)
- [x] Ek: Excel'de iki dilli Şehirler sayfası (v1.10.0, 2026-12-28)
- [x] Ek: Kanvas ayarları sağ panele taşındı (v1.11.0, 2026-12-28)
- [x] Ek: Panellerde akordion bölümler (v1.12.0, 2026-12-28)
- [x] Ek: Tek panel, sürükle bırak sıralama, kart üstü düğmeler (v1.13.0, 2026-12-28)
- [x] Ek: KZ / K / Z indirme düğmeleri (v1.14.0, 2026-12-28)
- [x] Ek: Gömülü medya ayrı dosyalara bölündü (v1.15.0, 2026-12-28)
- [ ] Aşama 8: Diğer ayrıntılar (kullanıcı yazacak)

## Sonraki aşama
Kullanıcı detayları yazacak. Temiz arka plan fotoğrafı ile deneme yapılmalı.

## Bilinen eksikler / ertelenenler
- İkonlar 10 sn döngüye, 128 px boyuta küçültüldü (asılları 206 MB). Açık hava otomatik verisi "Rüzgarlı" seçmez; elle seçilir.
- Kanvas başına farklı yerleşim / şablon yok (en fazla 6 şehir).

## Değişiklik günlüğü
- 2026-12-28, v1.15.0: js/klasor.js ve js/medya.js yerine js/gomulu/ içinde her varlık için ayrı dosya.
- 2026-12-28, v1.14.0: Üç indirme düğmesi: KZ (iki dil), K (Kurmancî), Z (Zazaki).
- 2026-12-28, v1.13.0: Sağ panel sola birleşti; kanvaslar sürükle bırak ve ok düğmeleriyle sıralanır; kopyala/sil kart üstünde; kartlar alt satıra geçer; ekleme düğmeleri kartların sonunda.
- 2026-12-28, v1.12.0: Sol ve sağ paneldeki bölümler akordion; her panelde aynı anda tek bölüm açık.
- 2026-12-28, v1.11.0: Seçili kanvas, şehirler ve tüm kanvas ayarları sağ panelde; sol panelde veri, dosya, Excel ve kayıt.
- 2026-12-28, v1.10.2: BASLAT.bat ve hazirla.ps1 çıkarıldı.
- 2026-12-28, v1.10.1: Kullanılmayan 6 büyük ikon (ayrı yedek ZIP'e, düzgün adlarla) ve css/fonts.css projeden çıkarıldı. images/, icons/, assets/ pakette.
- 2026-12-28, v1.10.0: Excel dışa/içe aktarmaya Şehirler sayfası (Türkçe, Zazaki, Kurmancî). Bilinen sorun: images/, icons/, assets/ yokken BASLAT.bat gömülü medyayı boşaltır; düzeltilmedi.
- 2026-12-28, v1.9.1: hava-metinleri.xlsx içindeki bölge adları (js/diller.js) ve Ortadoğu şehir adları (CITY_NAMES) varsayılan oldu. Excel'deki Şehirler sayfasını programın içe aktarması okumaz.
- 2026-12-25, v1.9.0: Arka plan hareketi (varsayılan hafif yakınlaşma); ayrı katman giriş/çıkış animasyonları (varsayılan ortadan açılma).
- 2026-12-25, v1.8.2: Varsayılan dil Kurmancî.
- 2026-12-25, v1.8.1: Varsayılan başlangıç günü "Yarın" (Bugün de seçilebilir).
- 2026-12-25, v1.8.0: Tek yazı tipi (Arial), dile göre jenerik ve fon müziği.
- 2026-12-25, v1.7.0: icons/ artık hareketli/sabit WebP ve PNG okuyor (ImageDecoder). 11 ikon pakete ve js/klasor.js içine eklendi.
- 2026-12-25, v1.6.1: Her kanvasta aynı yedek görsel çıkıyordu (fotoğraflar yüklenmemişti). Fotoğraflar 1920x1080 kırpılıp pakete eklendi.
- 2026-12-25, v1.2.0: Şehir listesi js/sehirler.js, veri js/hava.js. Kayıt anahtarı v2. Bölge başlıklarının ve Zazaki gün adlarının kullanıcıca onayı bekleniyor. Canlı API geliştirme ortamında denenemedi.
- 2026-12-25, v1.3.0: İki dil (js/diller.js), kayıt anahtarı v3. Kullanıcının göndereceğini söylediği bölge adı listesi mesajda yoktu; adlar Türkçeden çevrildi, onay bekliyor.
- 2026-12-25, v1.4.0: js/excel.js (ExcelJS). İçe alınan metinler project.texts içinde saklanır; şehir adları Excel dışındadır.
- 2026-12-25, v1.5.0: Sıra js/sehirler.js içindeki SCENE_ORDER listesinde.
- 2026-12-25, v1.6.0: hazirla.ps1 Linux PowerShell ile denendi; Windows üzerinde kullanıcı doğrulaması bekleniyor. ZIP artık örnek fotoğraf içermiyor.
- 2026-12-25, v1.0.0: İlk sürüm.
- 2026-12-25, v1.1.0: Tek şehir şablonu; Diyarbakır için temiz arka plan fotoğrafı bekleniyor.

## Teslim kuralları
Her aşamadan sonra tam proje ZIP'i ve güncel notlar.
