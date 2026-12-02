# Kanıt Çalışma

Teoremlerin İngilizce kanıtlarını sınavda kâğıda yazacak kadar ezberlemek için tarayıcıda çalışan bir uygulama. Kelime Çalışma'nın kardeşidir: aynı görünüm, aynı mantık. Kelime yerine kanıt cümleleriyle çalışır. Cümleleri doğru sıraya dizersin, kritik ifadeleri boşluk doldurarak bulursun, cümlelerin başını sonuyla eşleştirirsin. Sonra kanıtı ilk harflerine basarak yazar, cümle cümle hatırlarsın. Sonunda soruyu görüp kanıtı kâğıda yazar, adım adım açarak karşılaştırırsın. Yazdığın kanıtı ne zaman yeniden yazman gerektiğini uygulama söyler (bkz. [Aralıklı tekrar](#aralıklı-tekrar)).

Kurulum ve internet gerektirmez: `kanit-calisma.html` dosyasına çift tıklaman yeter. Formüller KaTeX ile PDF'teki gibi dizilir. KaTeX klasörün içinde gelir.

Gelen deste `math421-vize.json`. `MATH421_Ezberlenecek_12_Soru.pdf` dosyasındaki 12 soru ile 2 ekten, bir de soru bankasındaki (`MATH421_Vize_Hazirlik_v2.pdf`) S1, S3 ve S4'ten yapıldı. Her kanıtın "Sınavda yaz (English)" metni PDF'teki cümlelerle birebir aynıdır. Boşluk doldurma soruları, yanlış seçenekler ve Türkçe açıklamalar bu deste için yazıldı. Soru bankasında iskelet kutusu yok; S1, S3 ve S4'ün iskeleti "Çözüm ve anlatım" bölümünden kısaltıldı.

## Dosyalar

```
kanit-calisma.html     açılış dosyası
css/
  kanit-calisma.css    arayüz stilleri
  fonts.css            yazı tipleri (Kelime Çalışma ile aynı)
js/
  kanit-calisma.js     uygulamanın bütün kodu
katex/                 formül dizgisi (KaTeX 0.16.9) ve yazı tipleri
fonts/                 gömülü yazı tipleri (.woff2)
math421-vize.json      MATH 421 vize destesi: 17 kanıt, 152 cümle, 134 boşluk sorusu
math421-final.json     MATH 421 final destesi: 43 kanıt, 319 cümle, 250 boşluk sorusu
README.md              bu belge
```

Uygulama yanındaki klasörleri okur. Taşırken **klasörün tamamını** taşı.

## Başlarken

1. `kanit-calisma.html` dosyasına çift tıkla.
2. "Dosya seç" ile `math421-vize.json` dosyasını seç ya da dosyayı pencereye sürükle. Bunu bir kez yapman yeter; deste ve ilerlemen tarayıcıda saklanır.
3. Ana ekranda önce 12 soru PDF'teki öncelik sırasıyla dizilidir. Altında "Neredeyse bedava ekler" (S23, S25) ve "Soru bankasından ★★ sorular" (S1, S3, S4) gelir. Bir kanıta bas, kanıt sayfası açılır. Satırın solundaki kutu, kanıtı çalışma seçimine ekler (bkz. [Seçerek çalışmak](#seçerek-çalışmak)). Sırayı kendin de değiştirebilirsin (bkz. [Kanıtların sırası](#kanıtların-sırası)).

**Desteyi güncellemek:** Deste dosyası değiştiyse (örneğin yeni kanıt eklendiyse) "Diğer → Deste yükle…" ile aynı dosyayı yeniden seç. Kimliği aynı olduğu için deste güncellenir, ilerlemen ve seçimin yerinde kalır.

## Kanıt sayfası

PDF'teki üç kutu aynı renklerle durur: gri kutuda soru, sarı kutuda **iskelet (ezberle)**, mavi kutuda **Sınavda yaz (English)**.

**Kelimeleri gizle** (%0 · %25 · %50 · %75 · %100): mavi kutudaki kelimelerin ve formüllerin bir kısmı gizlenir. Kelimenin yalnızca ilk harfi görünür. Önce aklından söyle, sonra üstüne basıp aç. Açılan kelime sarıyla işaretli kalır; bir daha basınca yeniden gizlenir. Seviye arttıkça gizlenenler çoğalır, öncekiler gizli kalır. "Başka kelimeler" aynı oranda başka kelimeleri gizler. %100'de her şey gizlidir; bu, ilk harflerle ezberleme yöntemidir. Klavyede `→` sıradaki gizli yeri açar, `←` son açtığını yeniden gizler: kanıtı sesli söylerken elin farede kalmaz.

**Madde** (yalnızca (a), (b), (c) … maddeleri olan kanıtlarda): "Bütün kanıt · (a) · (b) · …" düğmeleriyle tek bir maddeyi seçersin. Seçince gri kutuda sorunun girişi ve yalnızca o madde, sarı kutuda o maddenin iskeleti, mavi kutuda o maddenin kanıtı durur; çalışma kartları da (Sırala, Boşluk doldur, Kâğıda yaz …) yalnızca o maddeyle tur açar. Düğmelerdeki yüzde o maddedeki ilerlemendir. Maddede çalıştığın her şey kanıtın ilerlemesine de sayılır. Seçtiğin madde kanıt başına saklanır. Bir maddenin bütün çalışma şekillerini bitirince sonuç ekranı **sıradaki maddeyi** önerir. Maddeler bölüm başlıklarından çıkar: `(a)`, `(b) (⇐)`, `(c)(i)` gibi harfle başlayan başlık yeni madde açar; ardından gelen başlıksız ya da `Lemma.`, `(ii)` gibi başlıklı bölümler o maddeye katılır.

Sayfanın üstündeki kartlar o kanıtın çalışma şekilleridir. Her kartın altındaki çubuk o şekildeki ilerlemeni gösterir.

## Çalışma şekilleri

| Çalışma şekli | Ne yaparsın |
| --- | --- |
| Sırala | Kanıtın karışık verilen cümlelerine doğru sırayla basarsın. Doğru cümle yukarıdaki mavi kutuya, adım başlığıyla birlikte yerleşir. Aynı yerde iki kez yanılırsan doğrusu yeşil çerçeveyle gösterilir. Uzun kanıtlar bölüm sınırından en çok 9 cümlelik tahtalara ayrılır. |
| Boşluk doldur | Kanıttaki kritik ifade (hangi uzay tam, hangi eşitsizlik, hangi test vektörü, hangi gerekçe) boş bırakılır; dört seçenekten doğrusunu seçersin. Üstte bir önceki cümle durur. Yanıldığın soru birkaç soru sonra yeniden gelir. Bazı sorularda cevaptan sonra kısa bir Türkçe açıklama çıkar. Son cevabını doğru verdiğin boşlukta seçenekler **kapalı** gelir: önce cevabı aklından söylersin, sonra seçenekleri açıp işaretlersin. Böylece soru tanımaktan hatırlamaya döner. "Diğer" menüsünden kapatılabilir. |
| Yarıları eşleştir | Cümleler "…, so" / "since …" gibi mantık bağlarından ikiye bölünmüştür: soldaki başı sağdaki sonuyla eşleştirirsin. Neyin neden çıktığını ezberletir. |
| İskeletle eşleştir | Sarı kutudaki iskeletin her parçasını kanıttaki adımın ilk cümlesiyle eşleştirirsin. En az üç iskelet parçası olan kanıtlarda çıkar. |
| İlk harflerle yaz | Kanıtın metni gizli gelir; kelimelerin yeri ve uzunluğu görünür. Her kelimenin **ilk harfine** basarsın, doğruysa kelime açılır. Formüle gelince onu aklından söyler, Boşluk tuşuyla açarsın. Takıldığın kelimeyi Enter gösterir; aynı kelimede iki yanlış harften sonra kelime kendiliğinden açılır. İki durumda da kelime kırmızı kalır ve o cümle yanlış sayılır. Bilemediğin formülü açtıktan sonra Backspace ile ya da üstüne basarak işaretlersin. Cümleleri kelimesi kelimesine oturtur. Kanıt en çok 4 cümlelik tahtalara ayrılır. |
| Sıradaki cümle | Kanıtı cümle cümle kurarsın: önceki cümleler görünür, sıradakini aklından söyler ya da kâğıda yazarsın, sonra açıp "Bildim" ya da "Bilemedim" dersin. "İlk harfler" ipucunu açarsan cümle bilinmemiş sayılır ve yeniden sorulur. Kâğıda yazmadan önceki son basamaktır. |
| Kâğıda yaz | Soruyu görürsün, kanıtı kâğıda yazarsın. Sonra adımları tek tek açıp her birinde "Yazmıştım" ya da "Eksik ya da yanlış" dersin. İki ipucu vardır: önce iskelet, yetmezse bütün kanıtın ilk harfleri. Yazma süren ilk adımı açana kadar sayılır ve bir önceki sürenle birlikte gösterilir. Sınavın provasıdır. |
| Karışık | Boşluk, sıralama ve yarı eşleştirmeden karışık bir tur. Ana ekrandaki "Seçerek çalış" panelinden, istediğin kanıtlarla açılır. Son cevabını yanlış verdiklerin önce gelir, sonra hiç çözmediklerin, sonra bir kez bildiklerin ve tekrar zamanı gelenler. |

Turda kanıtın sorusu en üstte, gri kutuda durur. "Soru" satırına basınca kapanır, bir daha basınca açılır; seçimin sonraki birimlerde ve sonraki turlarda da geçerli olur. Kâğıda yazda soru zaten görünür.

Her turun sonunda yanıldığın cümleler listelenir. "Yanlışları tekrar çalış" yalnızca onları sorar. Bir kanıtın içinden açtığın turdan sonra **sıradaki adım** önerilir: Sırala → Boşluk doldur → Yarıları eşleştir → İskeletle eşleştir → İlk harflerle yaz → Sıradaki cümle → Kâğıda yaz → sıradaki kanıt. Sıra, tanımaktan (doğru cevabı görünce seçmek) hatırlamaya (cevabı kendin üretmek) doğru gider.

Kâğıda yazda eksik çıkan adım olursa sonuç ekranı **Eksik adımları ilk harflerle çalış** der: yalnızca o adımları yazarsın, ardından **Yeniden kâğıda yaz** aynı kanıtı baştan sorar.

### Aralıklı tekrar

Bir kanıtı bir kez yazabilmek yetmez; unutmaya yüz tutmuşken yeniden yazmak onu kalıcı yapar. Uygulama, "Kâğıda yaz"daki sonuçlarına göre her kanıtı yeniden ne zaman yazman gerektiğini hesaplar:

| Adımın son durumu | Yeniden yazma zamanı |
| --- | --- |
| Eksik ya da yanlış | Hemen (aynı gün) |
| Art arda 1 kez doğru | 1 gün sonra |
| Art arda 2 kez doğru | 3 gün sonra |
| Art arda 3 kez doğru | 7 gün sonra |
| Art arda 4 ve daha çok | 14 gün sonra |

Kanıtın tekrar günü, yazdığın adımlarından en erken olanınkidir. Destede sınav tarihi varsa aralık, sınava kalan günün yarısını geçmez: sınav yaklaştıkça tekrarlar sıklaşır.

- Zamanı gelen kanıtın satırında **tekrar zamanı** işareti durur.
- Ana ekranın sağında **Bugünün tekrarı** kutusu çıkar. "Kâğıda yazarak tekrar et" o kanıtları, en çok geciken önce gelecek şekilde, tek turda sorar.
- "Seçerek çalış" panelindeki **Tekrarı gelenler** grubu aynı kanıtları başka bir çalışma şekliyle açar.
- Kanıt sayfasında "Kâğıda yaz" kartı sıradaki tekrarı yazar: "Tekrar: 3 gün sonra".

Öbür çalışma şekillerinde de aynı aralıklar geçerlidir: sağlam bildiğin bir cümlenin zamanı gelince Karışık turda ve kısa turlarda yeniden öne alınır.

### Seçerek çalışmak

Ana ekranın sağındaki **Seçerek çalış** paneli, birden çok kanıtla tek tur açar:

1. **Hangi kanıtlar?** Listede satırların solundaki kutularla istediğin kanıtları işaretle; panel kendiliğinden **Seçtiklerim**'e geçer. Hazır gruplar da var: Çalıştıklarım (en az bir kez çözdüklerin), Tekrarı gelenler (bkz. [Aralıklı tekrar](#aralıklı-tekrar)), İlk 4, İlk 8, Hepsi. Panelin altında hangi kanıtların tura gireceği yazar. Liste başlığındaki "Hepsini seç" ve "Seçimi temizle" bütün kutuları birden değiştirir. Kanıt sayfasındaki "Çalışma seçiminde" kutusu da aynı seçimi değiştirir.
2. **Çalışma şekli:** Karışık, Sırala, Boşluk doldur, Yarıları eşleştir, İskeletle eşleştir, İlk harflerle yaz, Sıradaki cümle ya da Kâğıda yaz. Seçtiğin kanıtlarda yeterli cümlesi olmayan şekil soluk görünür.
3. **Tur uzunluğu** ve **Başla**.

Tek bir şekille açılan turda kanıtlar listedeki sırayla gelir. Tur kısaysa en zayıf olduğun birimler seçilir, yine kanıt sırasıyla. "Kâğıda yaz" sınavdaki gibi karışık sırayla sorar: örneğin S7, S22 ve S21'i işaretleyip üçünü arka arkaya kâğıda yazabilirsin. Seçim her deste için ayrı saklanır; uygulamayı kapatıp açınca yerinde durur.

### Kanıtların sırası

Ana ekranda "Kanıtlar" başlığının yanındaki **Sırayı düzenle** listeyi düzenleme moduna alır:

- Satırı soldaki ⠿ tutamacından tutup sürükle (fareyle ya da parmakla). Ekranın kenarına yaklaşınca sayfa kendiliğinden kayar.
- Sağdaki ↑ ↓ satırı bir yer taşır. Odak düğmede kaldığı için klavyede Enter'a art arda basabilirsin.
- **Numara sırası** kanıtları kimliklerine göre dizer (S1.1, S1.2 … S6.2). **Deste sırası** destenin kendi sırasına döner.
- Ekler kendi gruplarının içinde taşınır, ana listeye geçmez.
- **Bitti** düzenlemeyi kapatır. Her taşıma anında kaydedilir.

Verdiğin sıra her yerde geçerlidir: satır numaraları, "İlk 4" ve "İlk 8", **sıradaki** işareti, kanıt sayfasındaki önceki ve sonraki düğmeleri, "Kanıtlar sırayla gelir" diyen turlar. Sıra her deste için ayrı saklanır ve ilerlemeye dokunmaz. Desteyi yeniden yüklersen sıran korunur; desteye sonradan eklenen kanıtlar destedeki yerlerinde görünür.

### Önerilen çalışma

Yeni bir kanıt için (ilk gün, yaklaşık 20–30 dakika):

1. **Anla.** Kanıt sayfasında iskeleti oku, sonra mavi kutuyu bir kez baştan sona oku. Her adımın neden bir öncekinden çıktığını kendine anlat; anlamadan ezberlenen kanıt çabuk dağılır.
2. **Tanı.** Sırala, Boşluk doldur, Yarıları eşleştir, İskeletle eşleştir: kanıtın akışını ve kritik ayrıntılarını oturtur.
3. **Üret.** İlk harflerle yaz, ardından Sıradaki cümle. Burada zorlanman iyidir: cevabı kendin çıkarmaya çalışmak, metni yeniden okumaktan çok daha kalıcıdır.
4. **Yaz.** Kâğıda yaz. Önce iskeleti aklından geçir, sonra ipucu açmadan yaz. Eksik çıkan adımları "Eksik adımları ilk harflerle çalış" ile çalışıp kanıtı yeniden yaz.

Sonraki günler:

5. Her çalışmaya **Bugünün tekrarı** ile başla; yeni kanıta ondan sonra geç. Tekrarı ertelemek, yeni kanıt öğrenmekten daha pahalıdır.
6. Bir oturumda tek kanıtın üstünde saatlerce durma. İki üç kanıtı sırayla çalış, arada "Seçerek çalış" panelinde Çalıştıklarım + Karışık ile öncekileri tazele: benzer kanıtları birbirinden ayırmayı böyle öğrenirsin.
7. Yolda ya da kâğıt yokken kanıt sayfasında kelimeleri %100 gizleyip kanıtı sesli söyle; `→` ile açarak kendini denetle.
8. Sınavdan önceki gün "Seçerek çalış"ta bütün kanıtları seçip Kâğıda yaz ile karışık sırada prova yap; sürelerine bak.
9. Zamanın yetmezse listenin başından başla.

## İlerleme

- Her cümle, boşluk ve adım için doğru ve yanlış sayısı, art arda doğru sayısı ve son cevabın zamanı tutulur. Bir kez doğru yarım, art arda iki kez doğru tam sayılır. Kanıtın yüzdesi yedi çalışma şeklinin hepsinden hesaplanır. İlk harflerle yaz ve Sıradaki cümle sonradan eklendi: daha önce çalıştığın kanıtların yüzdesi, bu ikisini de çalışana kadar eskisinden düşük görünür.
- Yüzde zamanla düşmez. Unutma payını yüzde değil **tekrar zamanı** işareti gösterir.
- Bir turda her öğenin yalnızca ilk cevabı sayılır. Yeniden sorulan boşluk ilerlemeyi değiştirmez.
- Ana ekranda yüzdesi %75'in altında kalan ilk kanıtta **sıradaki** işareti durur.
- "Bugün … cevap · %… doğru" satırı günün toplamıdır.
- "Diğer → Bu destenin ilerlemesini sıfırla" ilerlemeyi siler. Geri alınamaz; düğmeye iki kez basman gerekir.

İlerleme tarayıcının içinde saklanır. Aynı tarayıcıyla açtıkça yerinde durur. Site verilerini temizlersen silinir.

## Klavye

- Boşluk doldurmada `1`–`4` seçenekleri seçer. Seçenekler kapalı geldiyse `Enter` açar.
- Sıralamada rakam tuşları, tahtadaki o numaralı cümleyi seçer.
- İlk harflerle yazda harf tuşları kelimeyi yazar (büyük/küçük harf fark etmez; Türkçe klavyede `ı` ve `i` aynı sayılır). `Boşluk` formülü açar. `Enter` sıradaki yeri gösterir: kelimede yanlış sayılır, formülde yalnızca açar. `Backspace` son açtığın formülü "bilemedim" diye işaretler, bir daha basınca işareti kaldırır.
- Sıradaki cümlede `Enter` cümleyi açar, `İ` ilk harfleri ipucu olarak gösterir; `1` "Bildim", `2` "Bilemedim" demektir.
- Kâğıda yazda `Enter` sıradaki adımı açar; `1` "Yazmıştım", `2` "Eksik ya da yanlış" demektir.
- Kanıt sayfasında kelimeler gizliyken `→` sıradaki gizli yeri açar, `←` son açtığını yeniden gizler.
- Her cevaptan sonra `Enter` devam eder. `Esc` açık menüyü kapatır.

## Deste biçimi

Deste UTF-8 kodlu bir JSON dosyasıdır. Başka bir sınav için yeni kanıt eklemek ya da yeni bir deste yapmak istersen `math421-vize.json` dosyasını örnek al. Aynı `id` ile yeniden yüklenen deste güncellenir, ilerleme korunur. Alt çizgiyle başlayan alanlar (`_okuma`) yok sayılır.

```json
{
  "format": "kanit-destesi",
  "id": "math421-vize",
  "name": "MATH 421 · Vize",
  "exam": { "at": "2026-11-06T14:00:00+03:00", "text": "6 Kasım 2026 Cuma, 14:00 · ÇSM 501" },
  "how": "Ana ekranda görünen kısa çalışma notu",
  "proofs": [
    {
      "id": "S7", "rank": 1, "stars": 3,
      "title": "$Y$ Banach $\\Rightarrow B(X,Y)$ Banach",
      "why": "Neden önemli (ana ekranda görünür)",
      "src": "Kaynak",
      "q": "Sorunun İngilizce metni",
      "sk": "Türkçe iskelet",
      "parts": [
        { "label": "Step 1.", "sk": "Bu adımın iskelet parçası",
          "s": ["For each $x\\in X$, ... // so $(T_nx)$ is Cauchy in [[$Y$ ;; $X$ ;; $B(X,Y)$]]."] }
      ]
    }
  ]
}
```

| Alan | Açıklama |
| --- | --- |
| `format` | Her zaman `"kanit-destesi"`. |
| `exam` | İsteğe bağlı. Ana ekranda sınava kalan süre gösterilir. |
| `proofs[].id` | Kanıtın kimliği. İlerleme buna ve cümlenin sırasına bağlıdır. |
| `rank` | Ana ekrandaki sıra. `extra: true` olan kanıt "ek" olarak listenin sonunda durur. |
| `group` | Ek kanıtın ana ekrandaki başlığı, ör. `"Soru bankasından ★★ sorular"`. Aynı başlığı taşıyan ekler birlikte listelenir. |
| `q`, `sk` | Soru ve iskelet. Satır sonu `\n` ile; baştan sona `*…*` içindeki satır eğik yazılır, `**…**` kalın. |
| `parts[].label` | Adımın başlığı: `Step 1.`, `(⇒)`, `(a)` … Boş olabilir. |
| `parts[].sk` | O adımın iskelet parçası. "İskeletle eşleştir" bunu kullanır. |
| `parts[].s` | Adımın cümleleri. |

Cümlelerin içinde:

- **Formül:** satır içinde `$...$`, ayrı satırda `$$...$$` (LaTeX). JSON'da ters eğik çizgi iki kez yazılır: `$\\|x\\|$`.
- **Boşluk sorusu:** `[[doğru ;; yanlış 1 ;; yanlış 2 ;; yanlış 3 ## açıklama]]`. İlk seçenek doğru cevaptır. `##` sonrası isteğe bağlı açıklamadır. Boşluk formülün dışında durur: `$T=$ [[$T_N-(T_N-T)$ ;; ...]] $\in B(X,Y)$`. Okurken ve sıralamada boşluk yerine doğru cevap görünür.
- **Yarım cümle:** ` // ` cümleyi "Yarıları eşleştir" için ikiye böler, okurken görünmez. Bir cümlede en çok bir tane olur.

## Telefonda kullanmak

Dosyadan (`file://`) açılan sayfa telefonda zor açılır. Kelime Çalışma'daki gibi klasörü GitHub Pages'e koyabilir ya da bilgisayarda `python3 -m http.server 8000` ile sunabilirsin. Uygulama bir web adresinden açılınca, kayıtlı deste yoksa yanındaki `math421-vize.json` dosyasını kendisi yükler. İlerleme her cihazda ayrı tutulur; eşitleme yoktur.

## Bilinen sınırlar

- İlerleme yalnızca bu tarayıcıda durur. Yedek alma ve Google ile eşitleme yoktur.
- "Kâğıda yaz"da ve "Sıradaki cümle"de değerlendirmeyi sen yaparsın. Uygulama yazdığını görmez.
- "İlk harflerle yaz" kelimenin yalnızca ilk harfine bakar: aynı harfle başlayan iki kelimeyi ("compact" ile "complete") ayıramaz. Formülleri de kendin değerlendirirsin.
- Tekrar zamanı bu cihazın saatine ve bu tarayıcıdaki kayda göre hesaplanır.
- Boşluk sorularının yanlış seçenekleri elle yazıldı. Bazıları doğru bir ifade olabilir, ama o cümlenin o yerinde yazılan şey değildir. Soru, kanıtta yazanı sorar.
- Uygulama Chromium'da (Chrome, Edge) denendi. "İlk harflerle yaz" telefon genişliğinde ve yazı kutusundan yazarak denendi, ama gerçek bir telefon klavyesiyle denenmedi; harfler algılanmazsa "Kelimeyi göster" düğmesi ve formüle dokunmak yine çalışır.
