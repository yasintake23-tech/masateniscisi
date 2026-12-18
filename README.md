# Neon Pong Arena — 3D Masa Tenisi

Three.js, HTML, CSS ve JavaScript ile hazırlanmış, tarayıcıda çalışan gerçek zamanlı 3D masa tenisi oyunu. Oyuncu neon ışıklı bir arenada yapay zekâ rakibine karşı oynar; top fiziği, servis akışı, skor, ses efektleri ve mobil kontroller tek bir statik web uygulamasında sunulur.

## Özellikler

- Three.js ile gerçek zamanlı 3D masa, file, raketler, top, zemin, ışıklar ve gölgeler.
- Sabit zaman adımıyla çalışan top hareketi, yerçekimi, masa sekmesi ve file etkileşimi.
- Oyuncu raketine karşılık veren üç yapay zekâ zorluğu: **Rookie**, **Pro** ve **Elite**.
- Her sayıdan sonra oyuncunun servis kullandığı servis ve rally akışı.
- 7 sayıya ulaşan ilk taraf maçı kazanır.
- Fare hareketi, tıklama/sürükleme, dokunmatik hareket ve klavye ile oynama.
- Ana menü, zorluk seçimi, duraklatma, yeniden başlatma, rövanş ve menüye dönüş ekranları.
- Skor, rally sayısı, servis durumu ve anlık oyun mesajlarını gösteren duyarlı HUD.
- Kullanıcı etkileşimiyle etkinleşen Web Audio API ses efektleri.
- Masaüstü ve mobil ekranlar için uyarlanmış arayüz; dokunmatik cihazlarda servis düğmesi.

## Çalıştırma

Bu proje derleme adımı gerektirmeyen statik bir ES module uygulamasıdır. Three.js, import map üzerinden jsDelivr CDN'den yüklenir; bu nedenle `index.html` dosyasını `file://` ile açmak yerine bir HTTP sunucusu üzerinden çalıştırın.

### VS Code Live Server

1. Bu klasörü VS Code ile açın.
2. Live Server eklentisini kurun.
3. `index.html` üzerinde **Open with Live Server** seçeneğini kullanın.

### Node.js ile

```bash
npx serve .
```

Sonra terminalde gösterilen yerel adresi tarayıcıda açın. Alternatif olarak Python yüklü bir ortamda `python3 -m http.server` kullanılabilir.

## Kontroller

### Bilgisayar

- **Fareyi hareket ettirin:** Oyuncu raketini yatay ve dikey olarak konumlandırın.
- **Sol tık / fare düğmesi:** Servis başlatın veya gelen topa vurun.
- **Space:** Servis başlatın, topa vurun ya da oyunu duraklatın/devam ettirin.
- **Pause:** Oyunu duraklatın.
- **Restart:** Rally/maç akışını yeniden başlatın.

### Mobil

- Oyun alanında parmağınızı sürükleyin: raketi hareket ettirin.
- **SERVE / VUR** düğmesine dokunun: servis atın veya topa vurun.
- HUD üzerindeki duraklatma ve yeniden başlatma kontrollerini kullanın.

İlk kullanıcı etkileşiminde ses motoru etkinleşir. Tarayıcı otomatik ses oynatmayı kısıtlarsa bir kez oyun alanına veya düğmelere dokunun.

## Zorluklar

- **Rookie:** Daha uzun tepki süresi, düşük takip hassasiyeti ve daha güvenli ama daha yavaş vuruşlar.
- **Pro:** Dengeli tepki süresi, hız ve hedefleme.
- **Elite:** Daha kısa tepki süresi, yüksek takip hassasiyeti ve daha güçlü vuruşlar.

## Teknik yapı

- `index.html`: Uygulama kabuğu, import map ve oyun arayüzü.
- `styles.css`: Neon görsel tema, responsive HUD, menüler ve mobil düzen.
- `game.js`: Three.js sahnesi, modeller, oyun döngüsü, fizik, yapay zekâ, kontroller, skor ve ses.

Uygulama harici bir backend veya kullanıcı verisi gerektirmez. CDN erişimi olan güncel bir tarayıcı (WebGL ve ES modules destekli) yeterlidir.

## Lisans ve kaynaklar

Bu depo, proje geliştirme ve örnek kullanım amacıyla hazırlanmıştır. Three.js, MIT lisansı altında yayınlanan açık kaynak bir kütüphanedir; bu projede CDN üzerinden `0.164.1` sürümü kullanılmaktadır.
