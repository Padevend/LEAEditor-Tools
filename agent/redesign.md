```markdown
# LEAForge — Prompt de refactoring complet

## Contexte

LEAForge est un IDE de bureau (Electron + React + TypeScript) dédié au langage algorithmique LEA (pseudo-code francophone). Le projet existe déjà avec une architecture `workspaceStore` (Zustand), un éditeur Monaco (`LeaEditor`), un shell principal (`IdeShell`) et un panneau console (`ConsolePanel`). Ce prompt décrit les refactorisations et nouvelles implémentations à réaliser.

---

## 1. Interpréteur LEA — Refactoring complet

### 1.1 Architecture de l'interpréteur

Implémenter un interpréteur LEA complet en TypeScript pur, découplé de l'UI, exporté comme module standalone `@core/interpreter/LeaInterpreter`.

```
src/core/interpreter/
├── lexer.ts          # Tokenisation
├── parser.ts         # AST
├── interpreter.ts    # Évaluation de l'AST
├── environment.ts    # Portée des variables
├── types.ts          # Types LEA (entier, réel, chaîne, booléen, tableau, enregistrement)
└── errors.ts         # LeaRuntimeError, LeaParseError
```

L'interpréteur doit être **asynchrone** pour gérer les instructions bloquantes (`Lire`).

### 1.2 Instruction `Lire` — Saisie bloquante

**Comportement attendu :**
- Quand l'interpréteur rencontre `Lire x`, il **suspend l'exécution** et émet un événement `input_required` avec le nom de la variable attendue.
- L'UI affiche un prompt dans le terminal (console panel) et attend la saisie de l'utilisateur.
- L'utilisateur tape sa valeur et appuie sur Entrée.
- L'UI résout la promesse suspendue en passant la valeur saisie à l'interpréteur.
- L'interpréteur reprend l'exécution à partir de l'instruction suivante.

**Implémentation technique :**

```typescript
// Dans interpreter.ts
private async evalLire(varName: string): Promise<void> {
  const value = await this.requestInput(varName)
  this.env.set(varName, this.coerce(value))
}

// Mécanisme de suspension via Promise externe
private requestInput(varName: string): Promise<string> {
  return new Promise((resolve) => {
    this.emit('input_required', { varName, resolve })
  })
}
```

Le store expose `submitRuntimeInput(value: string)` qui résout la promesse en cours. Si aucune saisie n'est en attente, l'appel est ignoré.

### 1.3 Nouveau run — Écrasement du processus en cours

**Comportement attendu :**
- Un nouveau `runCurrent()` ou `debugCurrent()` **annule immédiatement** tout process d'interprétation en cours, même s'il est suspendu en attente de `Lire`.
- La console est vidée (ou marquée d'un séparateur `--- Nouveau run ---`).
- Un nouveau processus démarre proprement.

**Implémentation technique :**

```typescript
// Dans workspaceStore.ts
runCurrent: async () => {
  // 1. Annuler le process précédent
  get().abortController?.abort()
  const controller = new AbortController()
  set({ abortController: controller, consoleLines: [], runtime: { status: 'running', pointerLine: null } })

  // 2. Lancer le nouvel interpréteur avec le signal d'annulation
  const interpreter = new LeaInterpreter({ signal: controller.signal })
  interpreter.on('output', (line) => set((s) => ({ consoleLines: [...s.consoleLines, { type: 'output', text: line }] })))
  interpreter.on('input_required', ({ varName, resolve }) => {
    set({ runtime: { status: 'waiting_input', inputVar: varName } })
    set({ pendingInputResolve: resolve })
  })

  try {
    await interpreter.run(get().activeDoc.content)
    set({ runtime: { status: 'idle' } })
  } catch (e) {
    if (e.name !== 'AbortError') {
      set((s) => ({ consoleLines: [...s.consoleLines, { type: 'error', text: e.message }], runtime: { status: 'error' } }))
    }
  }
}
```

### 1.4 Instructions à implémenter exhaustivement

#### Entrées / Sorties
| Instruction | Comportement |
|---|---|
| `Ecrire expr` | Affiche `expr` dans la console, sans retour à la ligne |
| `EcrireLn expr` | Affiche `expr` + `\n` |
| `Lire var` | Suspend, attend saisie utilisateur, assigne à `var` |

#### Structures de contrôle
| Instruction | Notes |
|---|---|
| `Si cond Alors ... FinSi` | Avec `Sinon` et `SinonSi` optionnels |
| `TantQue cond Faire ... FinTantQue` | Boucle while |
| `Pour var De début À fin [Pas p] Faire ... FinPour` | Boucle for avec pas optionnel |
| `Répéter ... JusquÀ cond` | Boucle do-while |
| `Selon var Faire ... FinSelon` | Switch/case |

#### Fonctions et procédures
- `Fonction nom(params) : TypeRetour ... Retourner val ... FinFonction`
- `Procédure nom(params) ... FinProcédure`
- Passage par valeur (`val`) et par référence (`var`)
- Récursivité supportée

#### Types et variables
- `Variable x : Entier`, `Variable x : Réel`, `Variable x : Chaîne`, `Variable x : Booléen`
- `Variable tab : Tableau[1..n] de TypeBase`
- `Enregistrement NomType ... FinEnregistrement` + `Variable p : NomType`
- Affectation : `x ← expr`

#### Opérateurs
- Arithmétiques : `+`, `-`, `*`, `/`, `Div` (division entière), `Mod`
- Comparaison : `=`, `≠`, `<`, `>`, `≤`, `≥`
- Logiques : `Et`, `Ou`, `Non`
- Chaînes : concaténation avec `&` ou `+`

#### Fonctions standard intégrées
| Fonction | Description |
|---|---|
| `Longueur(ch)` | Longueur d'une chaîne |
| `SousChaine(ch, début, fin)` | Sous-chaîne |
| `Majuscule(ch)` / `Minuscule(ch)` | Casse |
| `EntierVers(x)` / `RéelVers(x)` | Conversions |
| `Aléatoire(min, max)` | Nombre aléatoire entier |
| `Abs(x)` / `Racine(x)` / `Puissance(x,n)` | Maths |
| `Arrondi(x)` / `Plancher(x)` / `Plafond(x)` | Arrondi |

### 1.5 Gestion des fichiers dans LEA — Implémentation complète

#### Instructions fichier LEA

```
OuvrirFichier chemin En Lecture|Ecriture|AjoutAs descripteur
FermerFichier descripteur
LireFichier descripteur, variable
EcrireFichier descripteur, expression
FinFichier(descripteur) → Booléen
```

#### Résolution des chemins

L'interpréteur reçoit un **chemin racine de workspace** (`workspaceRootPath`) depuis le store. La résolution suit ces règles :

| Format du chemin | Résolution |
|---|---|
| `chemin/relatif/fichier.txt` | Résolu depuis `workspaceRootPath` |
| `./fichier.txt` | Résolu depuis le dossier du fichier `.lea` courant |
| `../dossier/fichier.txt` | Remonte depuis le dossier courant |
| `/chemin/absolu/fichier.txt` | Chemin absolu système (utilisé tel quel) |

```typescript
function resolvePath(raw: string, workspaceRoot: string, currentFileDir: string): string {
  if (path.isAbsolute(raw)) return raw
  if (raw.startsWith('./') || raw.startsWith('../')) return path.resolve(currentFileDir, raw)
  return path.resolve(workspaceRoot, raw) // chemin relatif depuis la racine du projet
}
```

#### Sécurité
- Interdire tout chemin qui sortirait du `workspaceRootPath` (path traversal guard).
- Afficher une `LeaRuntimeError` explicite si le fichier n'existe pas en lecture.

---

## 2. Explorer de fichiers — Redesign VSCode-like complet

### 2.1 Composant `ExplorerTree`

Refactoriser `ExplorerTree` pour qu'il soit **visuellement et fonctionnellement identique** à l'explorateur de VSCode.

#### Structure visuelle

```
📁 mon-projet/               ← racine non-collapsable, en majuscules
  ▶ 📁 src/                  ← dossier fermé
  ▼ 📁 algorithmes/          ← dossier ouvert
      📄 tri_bulle.lea        ← fichier actif (surligné)
      📄 recherche.lea
  ▶ 📁 tests/
  📄 README.md
  📄 config.json
```

#### Règles d'affichage
- Les **dossiers** sont toujours affichés **avant** les fichiers (même tri que VSCode).
- Tri alphabétique insensible à la casse au sein de chaque groupe.
- L'entrée active (fichier ouvert) est **surlignée** avec `background: #1e2030` et un indicateur coloré `#7aa2f7` sur la bordure gauche.
- Indentation de **8px par niveau** avec une ligne de guidage verticale subtile (`border-left: 1px solid #292e42`).
- La flèche de dossier (`▶` / `▼`) est un chevron SVG animé (rotation CSS 90°), pas un caractère Unicode.

#### Icônes de fichiers

Utiliser **Lucide React** + mapping d'extension pour les icônes :

| Extension(s) | Icône Lucide | Couleur |
|---|---|---|
| `.lea` | `FileCode2` | `#7aa2f7` (bleu) |
| `.txt` | `FileText` | `#9aa5ce` |
| `.md` | `FileText` | `#7dcfff` |
| `.json` | `Braces` | `#e0af68` |
| `.csv` | `Table` | `#9ece6a` |
| `.png` `.jpg` `.jpeg` `.gif` `.svg` | `Image` | `#bb9af7` |
| `.pdf` | `FilePdf` → `FileText` | `#f7768e` |
| Dossier fermé | `Folder` | `#e0af68` |
| Dossier ouvert | `FolderOpen` | `#e0af68` |
| Fichier générique | `File` | `#565f89` |

#### Interactions
- **Simple clic sur un fichier** → ouvre dans l'éditeur (`openFile(path)`)
- **Simple clic sur un dossier** → toggle expand/collapse avec animation
- **Double-clic sur un fichier** → idem (compat VSCode)
- **Clic droit sur un fichier** → menu contextuel (voir §2.2)
- **Clic droit sur un dossier** → menu contextuel dossier (voir §2.2)
- Hover : `background: #1a1b26` avec transition 100ms

#### En-tête de l'explorer

```
EXPLORATEUR DE FICHIERS                    [+fichier] [+dossier] [⟳]
mon-projet/
  ...
```

Trois boutons icône dans l'en-tête :
- `FilePlus` → créer un nouveau fichier dans le dossier courant ou racine
- `FolderPlus` → créer un nouveau dossier
- `RotateCcw` → rafraîchir l'arborescence

### 2.2 Menu contextuel (Context menu)

Composant `ContextMenu` positionné absolument sous le curseur, style Tokyo Night :

**Pour un fichier :**
```
Ouvrir
Renommer          F2
Copier le chemin  Ctrl+Alt+C
──────────────────
Supprimer         Suppr
```

**Pour un dossier :**
```
Nouveau fichier
Nouveau dossier
──────────────────
Renommer          F2
──────────────────
Supprimer         Suppr
```

Style : `background: #1e2030`, `border: 1px solid #292e42`, `border-radius: 6px`, `box-shadow: 0 8px 24px rgba(0,0,0,0.5)`, items en `12px`, séparateurs `<hr style="border-color: #292e42">`.

### 2.3 Inline rename

Quand l'utilisateur clique "Renommer" ou appuie sur `F2` sur une entrée sélectionnée :
- Le nom du fichier/dossier se transforme en `<input>` inline, pré-sélectionné (sans l'extension).
- `Entrée` → valide et renomme sur le système de fichiers via `bridge.renameEntry(oldPath, newPath)`.
- `Échap` → annule.
- Validation : interdire les caractères `/`, `\`, `:`, `*`, `?`, `"`, `<`, `>`, `|`.

### 2.4 Watcher de système de fichiers

Le store doit observer les changements sur le dossier ouvert (via `bridge.watchDirectory`) et mettre à jour `explorerTree` en temps réel quand :
- Un fichier est créé, supprimé ou renommé depuis l'extérieur.
- Un sous-dossier est ajouté ou supprimé.

---

## 3. Store — Nouvelles actions et état

### 3.1 Nouvelles entrées dans `WorkspaceState`

```typescript
// Annulation de process
abortController: AbortController | null

// Input en attente
pendingInputResolve: ((value: string) => void) | null
runtimeInputVar: string | null  // nom de la variable attendue, pour afficher "Entrez x :"

// Explorer
explorerSelectedPath: string | null  // entrée actuellement sélectionnée (hover/focus)
explorerExpandedDirs: Set<string>    // dossiers ouverts

// Runtime enrichi
runtime: {
  status: 'idle' | 'running' | 'waiting_input' | 'debugging' | 'error' | 'finished'
  pointerLine: number | null
  inputVar: string | null   // variable attendue lors de waiting_input
}
```

### 3.2 Nouvelles actions

```typescript
// Annuler le run en cours
abortRun: () => void

// Soumettre la saisie utilisateur (résout pendingInputResolve)
submitRuntimeInput: (value: string) => void

// Explorer
selectExplorerEntry: (path: string) => void
toggleExpandDir: (path: string) => void
refreshExplorerTree: () => Promise<void>
createFile: (parentDirPath: string, name: string) => Promise<void>
createDirectory: (parentDirPath: string, name: string) => Promise<void>
renameEntry: (oldPath: string, newName: string) => Promise<void>
deleteEntry: (path: string) => Promise<void>
```

---

## 4. ConsolePanel — Améliorations UX

### 4.1 Affichage du prompt `Lire`

Quand `runtime.status === 'waiting_input'` :
- Afficher au bas du terminal un prompt stylé :
  ```
  ▶ Entrez la valeur de « x » :  [______________] [↵]
  ```
- Le champ input est `autofocus`.
- La couleur du label est `#7dcfff`, le contour du champ focus est `#7aa2f7`.
- Appuyer sur `Entrée` dans le champ déclenche `submitRuntimeInput`.

### 4.2 Types de lignes console

```typescript
type ConsoleLine =
  | { type: 'output';  text: string }
  | { type: 'input';   text: string; varName: string }  // écho de la saisie
  | { type: 'error';   text: string }
  | { type: 'system';  text: string }  // ex: "--- Nouveau run ---", "Exécution terminée en 0.42s"
  | { type: 'debug';   text: string; line: number }
```

Couleurs respectives : `#c0caf5`, `#73daca`, `#f7768e`, `#565f89`, `#e0af68`.

### 4.3 Barre d'état de la console

En-tête de `ConsolePanel` avec tabs :
```
[TERMINAL ×]  [PROBLÈMES]  [SORTIE]          [⛔ Stop]  [🗑 Vider]
```
- `Stop` (rouge, `#f7768e`) appelle `abortRun()`, visible seulement si `status !== 'idle'`.
- `Vider` efface `consoleLines`.

---

## 5. Contraintes techniques

- **Aucune régression** sur les imports/exports existants (`LeaEditor`, `ExplorerTree`, `ConsolePanel`, `IdeShell`, `useWorkspaceStore`).
- L'interpréteur est **synchrone-simulé via async/await** : pas de Web Worker dans un premier temps, mais l'API doit être compatible avec une migration future vers Worker.
- Les opérations fichier passent **toutes** par `getBridge()` pour rester compatibles Electron et web.
- Tout le code reste en **TypeScript strict** (`noImplicitAny`, `strictNullChecks`).
- Les composants React utilisent uniquement des **styles inline** avec la palette Tokyo Night (pas de Tailwind, pas de CSS modules) pour rester cohérents avec le redesign existant de `IdeShell`.
```

## theme (obligatoire)
### Tokyo Night
| Color&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; | Use |
| ---------- | ------------------------------------------------------------ |
| ![#f7768e](https://place-hold.it/15/f7768e/f7768e?text=+) `#f7768e` | This keyword, HTML elements, Regex group symbol, CSS units, Terminal Red |
| ![#ff9e64](https://place-hold.it/15/ff9e64/ff9e64?text=+) `#ff9e64` | Number and Boolean constants, Language support constants |
| ![#e0af68](https://place-hold.it/15/e0af68/e0af68?text=+) `#e0af68` | Function parameters, Regex character sets, Terminal Yellow |
| ![#cfc9c2](https://place-hold.it/15/cfc9c2/cfc9c2?text=+) `#cfc9c2` | Parameters inside functions (semantic highlighting only) |
| ![#9ece6a](https://place-hold.it/15/9ece6a/9ece6a?text=+) `#9ece6a` | Strings, CSS class names |
| ![#73daca](https://place-hold.it/15/73daca/73daca?text=+) `#73daca` | Object literal keys, Markdown links, Terminal Green |
| ![#b4f9f8](https://place-hold.it/15/b4f9f8/b4f9f8?text=+) `#b4f9f8` | Regex literal strings |
| ![#2ac3de](https://place-hold.it/15/2ac3de/2ac3de?text=+) `#2ac3de` | Language support functions, CSS HTML elements |
| ![#7dcfff](https://place-hold.it/15/7dcfff/7dcfff?text=+) `#7dcfff` | Object properties, Regex quantifiers and flags, Markdown headings, Terminal Cyan, Markdown code, Import/export keywords |
| ![#7aa2f7](https://place-hold.it/15/7aa2f7/7aa2f7?text=+) `#7aa2f7` | Function names, CSS property names, Terminal Blue |
| ![#bb9af7](https://place-hold.it/15/bb9af7/bb9af7?text=+) `#bb9af7` | Control Keywords, Storage Types, Regex symbols and operators, HTML Attributes, Terminal Magenta |
| ![#c0caf5](https://place-hold.it/15/c0caf5/c0caf5?text=+) `#c0caf5` | Variables, Class names, Terminal White |
| ![#a9b1d6](https://place-hold.it/15/a9b1d6/a9b1d6?text=+) `#a9b1d6` | Editor Foreground |
| ![#9aa5ce](https://place-hold.it/15/9aa5ce/9aa5ce?text=+) `#9aa5ce` | Markdown Text, HTML Text |
| ![#565f89](https://place-hold.it/15/565f89/565f89?text=+) `#565f89` | Comments |
| ![#414868](https://place-hold.it/15/414868/414868?text=+) `#414868` | Terminal Black |
| ![#24283b](https://place-hold.it/15/24283b/24283b?text=+) `#24283b` | Editor Background (Storm) |
| ![#1a1b26](https://place-hold.it/15/1a1b26/1a1b26?text=+) `#1a1b26` | Editor Background (Night) |