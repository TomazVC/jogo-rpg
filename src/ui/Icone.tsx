import { ICONES, type NomeIcone } from '../arte/icones'
import ornato from '../arte/ornato.svg'

export const Icone = ({ nome, tamanho = 24 }: { nome: NomeIcone; tamanho?: number }) => <svg className="ico" aria-hidden="true" viewBox="0 0 48 48" width={tamanho} height={tamanho} dangerouslySetInnerHTML={{ __html: ICONES[nome] }} />

export const Titulo = ({ children }: { children: string }) => <div className="titulo"><h2>{children}</h2><img src={ornato} alt="" width={168} height={21} /></div>

/** De 1, hostil, a 5, leal. */
export const Laco = ({ valor }: { valor: number }) => (
  <span className="laco" role="img" aria-label={`Laço ${valor} de 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= valor ? 'cheio' : ''} />)}</span>
)
