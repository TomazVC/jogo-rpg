import { useState } from 'react'
import { Download, Play, Settings, Sparkles, Trash2, Upload } from 'lucide-react'
import type { Campanha } from '../tipos'
import type { Conexao } from '../ia/conexao'
import { modelosDe } from '../ia/conexao'
import { baixar } from '../app/copia'
import { lugar, ponte } from '../app/ponte'
import { ir } from '../App'
import { campanhas as loja, livros as lojaLivros } from '../motor/armazem'
import { comparar, importar, importarAventura } from '../motor/arquivo'
import { apagarCampanha } from '../motor/mesa'
import { completarCampanha } from '../motor/tracos'
import { capituloAtual, novoId, sortearD20 } from '../motor/regras'
import { Dado, type Tom } from '../ui/Dado'
import { AvisoVersao } from '../app/Atualizar'
import { Retrato } from '../ui/Retrato'
import { Confirmar, lerArquivo, mensagemDe } from '../ui/pecas'

const estado = (c: Campanha) => c.situacao === 'morto' ? 'Encerrada: o personagem caiu' : c.situacao === 'fim' ? 'Aventura concluída' : `Capítulo ${capituloAtual(c).n}: ${capituloAtual(c).titulo}`

export function Inicio({ campanhas, conexao, recarregar }: { campanhas: Campanha[]; conexao: Conexao | null; recarregar: () => Promise<void> }) {
  const [valor, setValor] = useState<number>()
  const [tom, setTom] = useState<Tom>('neutro')
  const [apagar, setApagar] = useState<Campanha | null>(null)
  const [aviso, setAviso] = useState('')
  const [rolando, setRolando] = useState(false)

  const atual = campanhas.find((c) => c.situacao !== 'fim' && c.situacao !== 'morto')

  const importarArquivo = async () => {
    const f = await lerArquivo('.json,application/json')
    if (!f) return
    try {
      const texto = await f.text()
      const c = importar(texto)
      const aventura = importarAventura(texto)
      if (aventura && !(await lojaLivros.ler(aventura.id))) await lojaLivros.salvar(aventura)
      const aqui = await loja.ler(c.id)
      const caso = aqui ? comparar(completarCampanha(aqui), c) : 'nova'
      if (caso === 'antigo') { setAviso(`"${c.nome}" já está neste ${lugar()}, na mesma jogada do arquivo ou mais à frente. Nada mudou.`); return }
      await loja.salvar(caso === 'outra' ? { ...c, id: novoId(), nome: `${c.nome} (cópia)`, rev: 1 } : { ...c, rev: Math.max(c.rev ?? 0, aqui?.rev ?? 0) + 1 })
      await recarregar()
      setAviso(caso === 'avancou' ? `"${c.nome}" avançou até a última jogada do arquivo.` : `Campanha "${c.nome}" importada.`)
    } catch (e) { setAviso(mensagemDe(e)) }
  }

  return (
    <main className="pagina inicio" data-clima={rolando ? undefined : tom}>
      <button className="dado-heroi" aria-label="Rolar o dado" disabled={rolando} onClick={() => { setTom('neutro'); setRolando(true); setValor(undefined); setTimeout(() => setValor(sortearD20())) }}>
        <Dado valor={valor} tom={tom} tamanho={220} aoParar={() => { setRolando(false); setTom(valor === 20 ? 'sucesso' : valor === 1 ? 'falha' : 'neutro') }} />
      </button>
      <h1 className="marca">Vigésima</h1>
      <p className="lema">O jogo é o mestre. Você decide. O dado responde.</p>

      <AvisoVersao />
      <div className="acoes coluna">
        {atual && <button className="botao principal grande" onClick={() => ir(`campanha/${encodeURIComponent(atual.id)}`)}><Play size={18} /> Continuar campanha</button>}
        <button className={atual ? 'botao' : 'botao principal grande'} onClick={() => ir('nova')}>Nova campanha</button>
        <div className="acoes">
          <button className="botao" onClick={importarArquivo}><Upload size={17} /> Importar campanha</button>
          <button className="botao" onClick={() => ir('configuracoes')}>{conexao ? <><Settings size={17} /> Configurações</> : <><Sparkles size={17} /> Conectar minha IA</>}</button>
        </div>
      </div>
      <p className="ajuda centro" role="status">{aviso || (conexao ? `Mestre: ${modelosDe(conexao).find((m) => m.id === conexao.modelo)?.nome}${conexao.conta ? ', no plano do ChatGPT' : ''}` : 'Conecte sua IA para ela narrar, criar aventuras, personagens e retratos. Sem ela, a aventura incluída segue um roteiro fixo.')}</p>

      {campanhas.length > 0 && (
        <section className="lista" aria-labelledby="camp">
          <h2 id="camp">Suas campanhas</h2>
          <ul>
            {campanhas.map((c) => (
              <li key={c.id} className="cartao-campanha">
                <button className="abrir" onClick={() => ir(`campanha/${encodeURIComponent(c.id)}`)}>
                  <Retrato tracos={c.personagem.tracos} imagem={c.personagem.retrato} nome={c.personagem.nome} />
                  <span><strong>{c.nome}</strong><span>{c.personagem.nome}, {c.personagem.classe.nome} de nível {c.personagem.nivel}</span><span className="fraco">{estado(c)}</span></span>
                </button>
                <div className="lado">
                  <button className="icone" aria-label={`Exportar ${c.nome}`} title="Exportar" onClick={() => void baixar(c)}><Download size={18} /></button>
                  <button className="icone" aria-label={`Apagar ${c.nome}`} title="Apagar" onClick={() => setApagar(c)}><Trash2 size={18} /></button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {apagar && <Confirmar titulo="Apagar campanha" texto={`"${apagar.nome}" e todos os capítulos jogados serão apagados deste ${lugar()}${ponte ? ', com a cópia de segurança' : ''}. Não dá para desfazer. Se quiser guardar, exporte antes.`} sim="Apagar campanha" aoNao={() => setApagar(null)}
        aoSim={async () => { await apagarCampanha(apagar.id); setApagar(null); await recarregar() }} />}
    </main>
  )
}
