# Repère – compatible Expo Go

1. Installe Expo Go sur ton téléphone (Play Store / App Store).
2. Dans le dossier du projet :
   npm install
   npx expo install expo@latest
   npx expo install --fix      (aligne toutes les versions sur celle d'Expo Go)
   npx expo start
3. Scanne le QR code avec Expo Go (PC et téléphone sur le même Wi-Fi).
   Si ça bloque : npx expo start --tunnel

Dans Expo Go : connexion Google en mode démo (saisie du Gmail), notifications
désactivées sur Android. Dans l'APK : tout est actif (voir App.js, GoogleReal).
