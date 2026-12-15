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

---
## Version 1.1
- Icônes : police Ionicons embarquée dans l'APK (plugin expo-font) + chargement avant le premier écran.
- SOS : contact de confiance (nom + téléphone) toujours visible, appel et SMS en un geste.
- Photo de profil (caméra ou galerie), affichée sur l'accueil et le profil.
- Argent économisé : dépense quotidienne (calcul cigarettes × prix du paquet), semaine / mois / année, objectif d'achat.
- Rappels motivants toutes les 20 min (réglable : 1 h, 3 / jour, aucun) avec option silence la nuit.
- Logo dans toute l'app (écran de démarrage, intro, connexion, barre du haut, verrouillage).
- Nouvelle interface : dégradés, animations, retours haptiques, barre d'onglets animée.

## Générer l'APK
Envoie tout ce dossier sur le dépôt GitHub (branche principale) : l'action « Build APK » se lance
et publie repere.apk dans Releases > apk-latest (≈ 10 à 15 min).
