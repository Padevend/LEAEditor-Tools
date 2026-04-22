# Documentation technique — LEAForge

## Architecture
LEAForge suit une organisation **Feature-Sliced Design**:

- `src/app` : composition globale
- `src/pages` : page IDE
- `src/widgets` : shell principal IDE
- `src/features` : éditeur, explorer fichiers, console
- `src/entities` : état workspace central
- `src/shared` : types, moteur LEA, utilitaires de langage

## Stack
- Electron (process principal + preload sécurisé)
- Vite + React + TypeScript strict
- TailwindCSS (thème Tokyo Night)
- Zustand pour l'état applicatif
- Monaco Editor pour l'édition LEA

## API interne IPC
Bridge preload `window.leaForge`:
- fichiers: open/read/save/create/rename/delete
- dossier: open + listing
- settings: get/set persistés dans `userData/settings.json`
- menu: événements `menu-action` vers le renderer

## Interpréteur LEA
Localisation: `src/shared/lib/lea/interpreter.ts`

Pipeline:
1. `parseLea(source)` → validation + AST simplifié
2. exécution via `runLea(source)`
3. débogage via `debugLea(source, breakpoints, onStop)`

Nœuds supportés:
- affectation (`x <- expression`)
- `Lire`
- `Ecrire`
- `Si / Sinon / FinSi`
- `TantQue / FinTantQue`

Le moteur expose:
- sorties console
- erreurs de syntaxe/runtime
- snapshot variables
- arrêt sur breakpoint

## Qualité et maintenance
- Typage strict TypeScript
- Responsabilités découplées (UI, état, moteur)
- extensibilité prévue pour plugin system et enrichissement syntaxe LEA
