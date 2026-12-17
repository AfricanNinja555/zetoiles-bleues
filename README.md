# Zétoiles bleues

Carte céleste interactive pour découvrir les costumes et équipements pour enfants de Zétoiles bleues.

## Navigation

- Survolez une constellation pour voir son aperçu vidéo. Cliquez pour ouvrir son univers.
- Sur écran tactile, touchez une constellation. Le menu « Les univers » fonctionne aussi au clavier.
- Défilez pour faire tourner la carte. Le défilement mène ensuite à un seul espace réservé au film publicitaire.
- Fermez un univers avec « Carte céleste », le bouton de fermeture ou Échap.
- Le ciel respecte la préférence système de réduction des animations. Le bouton de pause arrête les étoiles filantes.

## Lancer le site localement

Depuis la racine du dépôt

~~~bash
python3 -m http.server 8000
~~~

Ouvrez http://localhost:8000.

## GitHub Pages

Dans les paramètres du dépôt, ouvrez **Pages** et choisissez **GitHub Actions** comme source. Dans **Actions**, lancez manuellement le workflow **Publier sur GitHub Pages**. GitHub affiche ensuite l’adresse du site dans le déploiement.

## Médias

Les six vidéos de sélection sont dans videos/selection/. Le skieur utilise skieur-canva-768p.mp4, exporté depuis Canva Saka en 1 344 × 768 à 24 i/s, avec audio AAC. L’aperçu skieur-canva.mp4 en 640 × 366 reste disponible. La version 3D précédente, skieur.mp4, et l’animatique sont conservées dans le dépôt.

La scène 3D précédente et son encodage sont reproductibles depuis la racine du dépôt avec Blender 4.3 et FFmpeg.

~~~bash
mkdir -p /tmp/zeta-final
ZETA_RENDER_DIR=/tmp/zeta-final blender -b -P production/skieur_animation.py -- --render
ZETA_RENDER_DIR=/tmp/zeta-final bash production/encoder_skieur.sh
~~~

Pour ajouter la publicité, placez le fichier dans videos/publicite.mp4 et remplacez const AD_VIDEO = null par const AD_VIDEO = "videos/publicite.mp4" dans app.js.

La carte et les figures sont dessinées en Canvas. Le fond haute définition, les images et les polices sont servis depuis le dépôt. La police Manrope est sous licence SIL OFL, disponible dans fonts/OFL.txt.

## Vérification

~~~bash
node scripts/check.mjs
~~~
