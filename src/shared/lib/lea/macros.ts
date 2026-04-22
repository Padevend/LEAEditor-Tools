export function expandMacro(input: string): string | null {
  if (input.trim() === '!algo') {
    return `Algorithme Nom\n\nVariable\n  x : Entier\n\nDébut\n  Ecrire \"Bonjour LEAForge\"\nFin\n`
  }
  return null
}
