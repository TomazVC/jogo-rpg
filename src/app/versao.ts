/** Verdadeiro se a versão publicada é mais nova que a instalada. */
export function maisNova(publicada: string, atual: string): boolean {
  const [a, b] = [publicada, atual].map((v) => v.split('.').map(Number))
  for (let i = 0; i < 3; i++) if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0)
  return false
}
