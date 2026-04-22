# Architecture LEAForge (FSD)

## Arborescence

```text
src/
├── app/
├── processes/
├── pages/
├── widgets/
├── features/
├── entities/
└── shared/
```

## Flux principal
- `electron/main.ts` gère fichiers, menu et settings
- `electron/preload.ts` expose un bridge sûr au renderer
- `entities/workspace/model/workspaceStore.ts` pilote l'état global IDE
- `widgets/ide-shell/ui/IdeShell.tsx` assemble l'interface complète
- `shared/lib/lea/*` contient langage, macros, parsing, exécution

## Décisions
- État centralisé pour synchroniser tabs, console, debug, explorer
- moteur LEA isolé dans `shared` pour testabilité et évolutivité
- interface modulaire pour remplacer des widgets sans toucher au cœur
