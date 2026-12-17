# Ouverture de Zétoiles bleues

Composition originale de 34 secondes, jouée en boucle sur le site.
La partition et les événements de rendu se trouvent dans `musique-originale.py`.

Le rendu utilise FluidSynth et la banque TimGM6mb de Tim Brechbill et David Bolton,
distribuée sous GPL-2. La banque de sons n’est pas incluse dans ce dépôt.
Source de la banque et de sa licence
https://github.com/musescore/musescore-old/commit/90c33ef9d87b3f5ff92efd3b07d89eb455fb1fef

Pour refaire le rendu, installer FluidSynth et NumPy, puis lancer
`python3 musique-originale.py /chemin/TimGM6mb.sf2`.
Encoder ensuite le WAV avec FFmpeg
`ffmpeg -i zetoiles-ouverture.wav -af 'loudnorm=I=-19:TP=-2:LRA=9' -codec:a libmp3lame -b:a 192k zetoiles-ouverture.mp3`.
