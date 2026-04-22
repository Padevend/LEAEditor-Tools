# Guide utilisateur — LEAForge

## Installation
À la racine du projet:

- `pnpm install`
- `pnpm dev`

## Utilisation rapide
1. `Open Folder` pour ouvrir un dossier de travail
2. `Open File` pour ouvrir un fichier `.lea`
3. Écrire/modifier dans l'éditeur
4. `Run` pour exécuter
5. `Debug` pour déboguer (avec breakpoints)

## Raccourcis
- `Ctrl + S` : sauvegarder
- `Ctrl + O` : ouvrir fichier
- `Ctrl + N` : nouveau fichier
- `Ctrl + Enter` : exécuter
- `F5` : debug

## Exécuter un algorithme
Exemple minimal:

```lea
Algorithme Test

Variable
  x : Entier

Début
  x <- 3
  Ecrire x
Fin
```

Le bouton `Run` est actif uniquement pour les fichiers `.lea`.

## Débogage
- Cliquez dans la marge des numéros de ligne pour poser un breakpoint
- Lancez `Debug`
- Variables et stack apparaissent dans le panel bas

## Settings
Deux modes disponibles:
- mode interactif (inputs)
- mode JSON brut (lecture rapide)

Options:
- thème
- police
- taille texte
- auto-save
- tab size
