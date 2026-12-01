# Weer-app

Nederlandstalige weer-app (Open-Meteo, geen API-key) met een coverfoto van de gekozen plek (Wikipedia).

- **Locatie invullen:** houd de coverfoto lang ingedrukt, of tik op 🔍. 
- **Mijn locatie:** tik op ◎ (GPS).
- **Per uur** en 7-daagse voorspelling onder de cover.

## Lokaal draaien
```
npm run serve   # http://localhost:8080
```

## APK bouwen
```
./build-apk.sh  # resultaat: build/weer-debug.apk
```
Het script controleert Node/JDK 17–21, downloadt zo nodig de Android SDK, genereert het Capacitor Android-project en draait Gradle.
