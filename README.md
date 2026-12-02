# Weer-app

Nederlandstalige weer-app (Open-Meteo, geen API-key) met een coverfoto van de gekozen plek (Wikipedia).

- **Foto's:** de bolletjes bovenaan zijn andere (Unsplash-)foto's van de stad; tik erop of veeg over de cover.
- **Locatie invullen:** houd de coverfoto lang ingedrukt, of tik op 🔍. 
- **Mijn locatie:** tik op ◎ (GPS).
- **Per uur** en 7-daagse voorspelling onder de cover.

## Stockfoto's per stad
De coverfoto komt van **Unsplash** (zoekt op de ingevulde stad). Maak een gratis Access Key op
https://unsplash.com/developers en zet die in `www/config.js` (`UNSPLASH_KEY`, zie `config.example.js`; wordt niet gecommit), of bouw met
`UNSPLASH_KEY=... ./build-apk.sh`. Zonder key valt de app terug op Wikipedia/Wikimedia Commons.

## Lokaal draaien
```
npm run serve   # http://localhost:8080
```

## Hosten in Termux
```
curl -fsSL https://raw.githubusercontent.com/K1MES-VO1D/weer-app/main/termux-install.sh | bash
weer-start   # http://localhost:8080
```
Optioneel met `UNSPLASH_KEY=... PORT=8080` voor het `bash`-commando.

Bijwerken naar de nieuwste versie (je Unsplash-key blijft bewaard):
```
weer-update
UNSPLASH_KEY=jouw_key weer-update   # key meteen opslaan/vervangen
``` Met Termux:Boot start de app na een reboot vanzelf.

## APK bouwen
```
./build-apk.sh  # resultaat: build/weer-debug.apk
```
Het script controleert Node/JDK 17–21, downloadt zo nodig de Android SDK, genereert het Capacitor Android-project en draait Gradle.

### Via GitHub Actions
De workflow `.github/workflows/build-apk.yml` bouwt de APK in de cloud: tabblad **Actions → Build Android APK → Run workflow**, daarna download je `weer-debug-apk` onder *Artifacts*. Bij een tag (`git tag v1.0 && git push --tags`) komt de APK ook bij de **Releases**. Optioneel: zet je Unsplash-key als repository-secret `UNSPLASH_KEY`.
