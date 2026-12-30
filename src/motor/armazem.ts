import type { Campanha, Rascunho } from '../tipos'
import type { Livro } from './livro'

/** IndexedDB: cabe livro e retrato, o que não cabe no localStorage. */
let conexao: Promise<IDBDatabase> | null = null
function abrir() {
  conexao ??= new Promise((ok, erro) => {
    const r = indexedDB.open('vigesima', 1)
    r.onupgradeneeded = () => {
      for (const nome of ['campanhas', 'livros', 'rascunhos']) r.result.createObjectStore(nome, { keyPath: 'id' })
    }
    r.onsuccess = () => ok(r.result)
    r.onerror = () => { conexao = null; erro(r.error) }
  })
  return conexao
}

async function tx<T>(loja: string, modo: IDBTransactionMode, faz: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrir()
  return new Promise((ok, erro) => {
    const t = db.transaction(loja, modo)
    const r = faz(t.objectStore(loja))
    t.oncomplete = () => ok(r.result)
    t.onerror = () => erro(t.error)
    t.onabort = () => erro(t.error)
  })
}

const loja = <T extends { id: string }>(nome: string) => ({
  listar: () => tx<T[]>(nome, 'readonly', (s) => s.getAll()),
  ler: (id: string) => tx<T | undefined>(nome, 'readonly', (s) => s.get(id)),
  salvar: (v: T) => tx(nome, 'readwrite', (s) => s.put(v)),
  apagar: (id: string) => tx(nome, 'readwrite', (s) => s.delete(id)),
})

export const campanhas = loja<Campanha>('campanhas')
export const livros = loja<Livro>('livros')
export const rascunhos = loja<Rascunho>('rascunhos')
