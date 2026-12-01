# Weer-app

Nederlandstalige weer-app (Open-Meteo, geen API-key) met een coverfoto van de gekozen plek (Wikipedia).

- **Locatie invullen:** houd de coverfoto lang ingedrukt, of tik op 🔍. 
- **Mijn locatie:** tik op ◎ (GPS).
- **Per uur** en 7-daagse voorspelling onder de cover.

## Stockfoto's per stad
De coverfoto komt van **Unsplash** (zoekt op de ingevulde stad). Maak een gratis Access Key op
https://unsplash.com/developers en zet die in `www/config.js` (`UNSPLASH_KEY`), of bouw met
`UNSPLASH_KEY=... ./build-apk.sh`. Zonder key valt de app terug op Wikipedia/Wikimedia Commons.

## Lokaal draaien
```
npm run serve   # http://localhost:8080
```

## APK bouwen
```
./build-apk.sh  # resultaat: build/weer-debug.apk
```
Het script controleert Node/JDK 17–21, downloadt zo nodig de Android SDK, genereert het Capacitor Android-project en draait Gradle.
