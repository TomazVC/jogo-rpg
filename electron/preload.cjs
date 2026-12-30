const { contextBridge, ipcRenderer } = require('electron')
const chamar = (canal) => async (...args) => {
  const r = await ipcRenderer.invoke(canal, ...args)
  if (r.erro) throw new Error(r.erro)
  return r.valor
}
contextBridge.exposeInMainWorld('vigesima', {
  tipo: 'windows',
  ler: chamar('ler'), gravar: chamar('gravar'),
  escutar: chamar('escutar'), entrar: chamar('entrar'), cancelar: chamar('cancelar'), pedir: chamar('pedir'),
})
