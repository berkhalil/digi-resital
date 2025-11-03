# Kullanıcıya Ait Yapılacaklar

Aşağıdaki maddeler, kodsuz platform ve Supabase tarafında tamamlanması gereken el adımlarını listeler. Mevcut repo içindeki ayarlamalar bunlara zemin hazırlar.

## 1. Supabase Kurulumu
- [ ] Supabase projesi oluştur ve `project_ref`, `anon key`, `service_role key` değerlerini al.
- [ ] `.env.local` ve `.env.example` dosyalarındaki placeholder değerleri gerçek anahtarlarla değiştir.
- [ ] Supabase CLI ile giriş yap: `npx supabase login`.
- [ ] `supabase/config.toml` içindeki `project_id` değerini kendi proje referansınla güncelle.
- [ ] Migrasyonları çalıştır: `npx supabase db push` veya `npx supabase db reset`.
- [ ] Storage'da `documents` isimli bucket oluştur, public erişimi kapat.

## 2. No-Code Platform (ör. Bubble)
- [ ] Yeni Bubble projesi aç ve renk/stil rehberini uygula (docs/no-code-blueprint.md).
- [ ] Supabase REST API bağlantısını tanımla, tablolar için CRUD endpoint'lerini oluştur.
- [ ] Ekranları blueprint'e göre oluştur: Login, Dashboard, Belgelerim, Müşteri Bilgileri, Ayarlar, İmza Akışı.
- [ ] Supabase Auth login akışını Bubble üzerinde konfigüre et (API Connector + token saklama).
- [ ] Supabase Storage upload ve Signed URL alma işlemlerini Bubble workflows içine ekle.

## 3. Otomasyon ve Entegrasyonlar
- [ ] Make veya n8n hesabı oluştur.
- [ ] Supabase webhook → e-posta/SMS daveti senaryosunu kur.
- [ ] PDF API (PDF.co / Documenso) için API anahtarlarını al, imza sonrası PDF oluşturma senaryosu ekle.
- [ ] Google Drive entegrasyonu için hedef klasör oluştur ve Make senaryosuna ekle.
- [ ] OpenAI API key al ve belge taslağı üretimi için senaryo kur.

## 4. Güvenlik & Test
- [ ] Supabase RLS politikalarını test et (farklı kullanıcıyla giriş).
- [ ] İmza davet linklerinin süre aşımı, yanlış doğrulama kodu vb. durumlarını kontrol et.
- [ ] Mobil ve tablet cihazlarda UI testleri yap.
- [ ] PDF çıktısındaki dijital mühür ve zaman damgasını doğrula.
- [ ] Yedekleme senaryosunun Drive’da dosya oluşturduğunu kontrol et.

Bu adımlar tamamlandığında uygulama canlıya almaya hazır hale gelir. Herhangi bir engelle karşılaşırsan belirli adımı ilet, beraber çözelim.
