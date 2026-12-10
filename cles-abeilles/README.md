# Clés d'identification d'abeilles

Site statique (HTML/CSS/JS, sans dépendance). Les clés sont des fichiers JSON : le code n'a jamais besoin d'être modifié pour ajouter une clé.

## Lancer en local
Les fichiers JSON sont chargés via `fetch`, il faut donc un petit serveur (pas de double-clic sur index.html) :

    cd cles-abeilles
    python3 -m http.server 8000      # puis ouvrir http://localhost:8000

Hébergement : GitHub Pages, Netlify, ou n'importe quel hébergement de fichiers statiques.

## Arborescence
    index.html            page unique
    css/style.css         apparence et mises en page des photos
    js/app.js             moteur (navigation, validation, visionneuse)
    data/index.json       liste des clés affichées dans le menu
    data/cles/*.json      une clé = un fichier
    images/               vos photos (dossiers libres : images/andrena/…)

## Ajouter une clé
1. Copier `data/cles/bourdons.json` en `data/cles/ma-cle.json` et le modifier.
2. Ajouter `"ma-cle.json"` dans la liste `cles` de `data/index.json`.
Les liens cassés (un `go` qui pointe nulle part) sont signalés en rouge en haut de la page.

## Format d'une clé
    { "id": "ma-cle",                       // identifiant unique (sert dans l'URL)
      "meta": { "titre", "desc", "version" },
      "start": "q1",                        // premier nœud
      "nodes": {
        "q1": { "q": "Question ?",
                "layout": "liste|grille|large",      // disposition des choix
                "imgs": [ ... ], "imgLayout": "bande",  // photos de la question (facultatif)
                "choices": [
                  { "t": "Texte du choix", "go": "q2",   // q2 = autre nœud OU un résultat
                    "imgs": [ ... ], "imgLayout": "mosaique" } ] } },
      "results": {
        "r1": { "nom", "latin", "type", "periode", "desc", "confusions",
                "imgs": [ ... ], "imgLayout": "mosaique" } } }

Une image : `{ "src": "images/andrena/profil.jpg", "alt": "…", "legende": "Vue de profil", "credit": "Auteur" }`

## Mises en page
- `layout` (question) : `liste` (photo à gauche), `grille` (cartes), `large` (pleine largeur)
- `imgLayout` (question, choix, résultat) : `unique`, `bande` (défilement), `mosaique` (1 grande + vignettes), `grille`

## URL partageables
`#/bourdons/0.1` = clé « bourdons », 1er choix puis 2e choix. Le bouton retour du navigateur fonctionne.
