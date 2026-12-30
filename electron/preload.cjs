const { contextBridge, ipcRenderer } = require('electron')
const chamar = (canal) => async (...args) => {
  const r = await ipcRenderer.invoke(canal, ...args)
  if (r.erro) throw new Error(r.erro)
  return r.valor
}
const ouvintes = new Map()
let numero = 0
ipcRenderer.on('parte', (_, id, parte) => {
  ouvintes.get(id)?.(parte)
  if (parte.fim || parte.erro) ouvintes.delete(id)
})
const emPartes = (canal) => async (ouvir, ...args) => {
  const id = ++numero
  ouvintes.set(id, ouvir)
  try { await chamar(canal)(id, ...args) } catch (e) { ouvintes.delete(id); throw e }
}
contextBridge.exposeInMainWorld('vigesima', {
  tipo: 'windows',
  ler: chamar('ler'), gravar: chamar('gravar'),
  escutar: chamar('escutar'), entrar: chamar('entrar'), cancelar: chamar('cancelar'), pedir: chamar('pedir'),
  buscar: (pedido, ouvir) => emPartes('buscar')(ouvir, pedido),
  guardarCopia: chamar('guardarCopia'), abrirCopias: chamar('abrirCopias'),
  versoes: chamar('versoes'), atualizar: (ouvir) => emPartes('atualizar')((p) => ouvir(Number(p.texto))),
})
