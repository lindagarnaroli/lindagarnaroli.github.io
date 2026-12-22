# LGA · Linda Garnaroli

Sito portfolio in HTML e CSS, costruito sulla **griglia di Bootstrap 5** a partire dal design Figma "ONE".

- `index.html` – home: Chi sono, Lavori, Esperienze (con overlay), Storia dell'artigianato, Manifesto, Contatti
- `storia-*.html` – le sei pagine della storia dell'artigianato
- `css/style.css` – stile del sito (colori, tipografia, versione desktop e mobile)
- `js/main.js` – menu mobile, striscia della storia, anteprima occhiali
- `img/` – fotografie

## Griglia
- Desktop (≥ 992 px): 12 colonne, margini 64 px, spazio tra le colonne 20 px
- Mobile: margini 20 px, spazio tra le colonne 16 px; i blocchi si impilano con il testo prima delle immagini

## Vedere il sito in locale
Apri `index.html` nel browser, oppure da terminale nella cartella:

```
python3 -m http.server 8000
```

e visita http://localhost:8000

Font: Bricolage Grotesque e DM Sans (Google Fonts). Le foto delle pagine storia riportano i crediti in fondo a ogni pagina.

## Struttura delle cartelle
- `css/bootstrap-grid.css` – griglia di Bootstrap 5.3.3 (righe, colonne, utility)
- `css/main.css` – basi: variabili, tipografia, contenitore della griglia, elementi ricorrenti
- `css/style.css` – stile delle sezioni, versione desktop e mobile
- `js/main.js` – menu, animazioni, striscia della storia
- `js/occhiali-3d.js` – modello 3D degli occhiali e prova sul viso
- `assets/` – video e modello 3D
- `img/` – fotografie
- `index.html` e `storia-*.html` – le pagine
