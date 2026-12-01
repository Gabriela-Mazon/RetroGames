import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import heroAcervo from '../../assets/hero-acervo.jpg'
import { jogoApi, plataformaApi, generoApi } from '../../api/servicos'
import { obterMensagemErro } from '../../api/erros'
import { useAutenticacao } from '../../hooks/useAutenticacao'

import CardJogo from '../../components/CardJogo'
import Paginacao from '../../components/Paginacao'

import {
  Carregando,
  MensagemErro,
  EstadoVazio,
} from '../../components/MensagensEstado'

function Catalogo() {
  const [parametros, setParametros] = useSearchParams()
  const { estaAutenticado } = useAutenticacao()

  const [plataformas, setPlataformas] = useState([])
  const [generos, setGeneros] = useState([])
  const [erroFiltros, setErroFiltros] = useState('')

  const [resultado, setResultado] = useState(null)
  const [tentativa, setTentativa] = useState(0)

  const consulta = parametros.toString()
  const chaveConsulta = `${consulta}|${tentativa}`

  const busca = parametros.get('busca') || ''
  const idPlataforma = parametros.get('idPlataforma') || ''
  const idGenero = parametros.get('idGenero') || ''
  const temFiltrosAtivos = Boolean(busca || idPlataforma || idGenero)

  const atualizando = resultado?.chave !== chaveConsulta
  const carregandoInicial = !resultado || (!resultado.dados && atualizando)

  // Carregar as opções de filtros ao abrir o catálogo.
  useEffect(() => {
    let ativo = true

    async function carregarFiltros() {
      try {
        const [listaPlataformas, listaGeneros] = await Promise.all([
          plataformaApi.listar(),
          generoApi.listar(),
        ])

        if (ativo) {
          setPlataformas(listaPlataformas)
          setGeneros(listaGeneros)
        }
      } catch (falha) {
        if (ativo) {
          setErroFiltros(obterMensagemErro(falha))
        }
      }
    }

    carregarFiltros()

    return () => {
      ativo = false
    }
  }, [])

  // Buscar os jogos sempre que a URL mudar.
  useEffect(() => {
    let ativo = true

    async function carregarJogos() {
      const parametrosConsulta = new URLSearchParams(consulta)

      const filtros = {
        pagina: Math.max(
          1,
          Number(parametrosConsulta.get('pagina')) || 1
        ),
        tamanhoPagina: 12,
      }

      if (parametrosConsulta.get('busca')) {
        filtros.busca = parametrosConsulta.get('busca')
      }

      if (parametrosConsulta.get('idPlataforma')) {
        filtros.idPlataforma = parametrosConsulta.get('idPlataforma')
      }

      if (parametrosConsulta.get('idGenero')) {
        filtros.idGenero = parametrosConsulta.get('idGenero')
      }

      try {
        const dados = await jogoApi.listar(filtros)

        if (ativo) {
          setResultado({
            chave: chaveConsulta,
            dados,
            erro: '',
          })
        }
      } catch (falha) {
        if (ativo) {
          setResultado({
            chave: chaveConsulta,
            dados: null,
            erro: obterMensagemErro(falha),
          })
        }
      }
    }

    carregarJogos()

    return () => {
      ativo = false
    }
  }, [consulta, chaveConsulta])

  function alterarFiltro(nome, valor) {
    const novos = new URLSearchParams(parametros)

    if (valor) {
      novos.set(nome, valor)
    } else {
      novos.delete(nome)
    }

    // Ao alterar um filtro, voltar para a primeira página.
    novos.delete('pagina')

    setParametros(novos)
  }

  function pesquisar(evento) {
    evento.preventDefault()

    const formulario = new FormData(evento.currentTarget)
    const texto = String(formulario.get('busca') || '').trim()

    alterarFiltro('busca', texto)
  }

  function limparFiltros() {
    setParametros(new URLSearchParams())
  }

  function mudarPagina(novaPagina) {
    const novos = new URLSearchParams(parametros)

    novos.set('pagina', String(novaPagina))

    setParametros(novos)
  }

  const dados = resultado?.dados ?? null
  const erroJogos = !atualizando ? (resultado?.erro || '') : ''

  return (
    <section>
      <div className="rg-hero-editorial mb-4">
        <div className="row g-4 align-items-center p-4 p-md-5">
          <div className="col-12 col-lg-7">
            <span className="rg-hero-eyebrow">Acervo retrô de colecionador</span>
            <h1 className="display-6 fw-bold mb-2">Catálogo de jogos</h1>
            <p className="rg-hero-lead mb-3">
              Cartuchos e mídias físicas revisadas por plataforma e estado de conservação, com estoque atualizado em tempo real.
            </p>

            <div className="rg-hero-badges mb-4">
              <span className="rg-hero-tag">Mídia física revisada</span>
              <span className="rg-hero-tag">Conservação classificada</span>
              <span className="rg-hero-tag">Estoque em tempo real</span>
            </div>

            <div className="d-flex flex-wrap gap-2">
              <a href="#filtros-catalogo" className="btn btn-primary">
                Explorar catálogo
              </a>
              {!estaAutenticado && (
                <Link to="/cadastro" className="btn btn-outline-secondary">
                  Criar conta grátis
                </Link>
              )}
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <figure className="rg-hero-frame mb-0">
              <img
                src={heroAcervo}
                alt="Ilustração editorial de cartuchos e consoles clássicos do acervo RetroGames"
                className="rg-hero-img"
              />
              <figcaption className="rg-hero-caption d-flex justify-content-between align-items-center">
                <span>8-bit a 32-bit</span>
                <span>Edição revisada</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>

      {erroFiltros && (
        <MensagemErro mensagem={erroFiltros} />
      )}

      <div className="row g-4 align-items-start">
        <div className="col-12 col-lg-3">
          <aside id="filtros-catalogo" className="rg-filter-sidebar" aria-label="Filtros do catálogo">
            <h2 className="rg-filter-heading">Filtrar acervo</h2>

            <form onSubmit={pesquisar} className="d-grid gap-3">
              <div>
                <label htmlFor="busca" className="form-label fw-semibold">
                  Pesquisar jogo
                </label>

                <input
                  key={busca}
                  id="busca"
                  name="busca"
                  className="form-control"
                  placeholder="Digite o nome do jogo"
                  defaultValue={busca}
                />
              </div>

              <div>
                <label htmlFor="plataforma" className="form-label fw-semibold">
                  Plataforma
                </label>

                <select
                  id="plataforma"
                  className="form-select"
                  value={idPlataforma}
                  onChange={(evento) =>
                    alterarFiltro('idPlataforma', evento.target.value)
                  }
                >
                  <option value="">Todas</option>

                  {plataformas.map((plataforma) => (
                    <option key={plataforma.id} value={plataforma.id}>
                      {plataforma.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="genero" className="form-label fw-semibold">
                  Gênero
                </label>

                <select
                  id="genero"
                  className="form-select"
                  value={idGenero}
                  onChange={(evento) =>
                    alterarFiltro('idGenero', evento.target.value)
                  }
                >
                  <option value="">Todos</option>

                  {generos.map((genero) => (
                    <option key={genero.id} value={genero.id}>
                      {genero.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="d-grid gap-2 pt-1">
                <button type="submit" className="btn btn-primary w-100">
                  Buscar
                </button>

                {temFiltrosAtivos && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary w-100"
                    onClick={limparFiltros}
                  >
                    Limpar filtros
                  </button>
                )}
              </div>
            </form>

            {plataformas.length > 0 && (
              <div className="mt-4 pt-3 border-top">
                <p className="small fw-bold text-muted mb-2">Atalhos por console</p>
                <div className="rg-quick-chips">
                  {plataformas.map((plataforma) => {
                    const ativa = String(plataforma.id) === idPlataforma
                    return (
                      <button
                        key={plataforma.id}
                        type="button"
                        className={`rg-quick-chip ${ativa ? 'is-active' : ''}`}
                        aria-pressed={ativa}
                        onClick={() =>
                          alterarFiltro('idPlataforma', ativa ? '' : String(plataforma.id))
                        }
                      >
                        {plataforma.nome}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}
          </aside>
        </div>

        <div className="col-12 col-lg-9">
          {carregandoInicial ? (
            <Carregando texto="Carregando jogos..." />
          ) : erroJogos ? (
            <MensagemErro
              mensagem={erroJogos}
              aoTentarNovamente={() => setTentativa((valor) => valor + 1)}
            />
          ) : (
            <>
              <div className="rg-results-bar d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <p className="text-muted fw-medium mb-0">
                  {dados.totalItens} jogo(s) encontrado(s).
                  {atualizando && (
                    <span className="ms-2 small rg-status-updating" role="status">
                      Atualizando…
                    </span>
                  )}
                </p>

                {temFiltrosAtivos && (
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary"
                    onClick={limparFiltros}
                  >
                    Limpar filtros
                  </button>
                )}
              </div>

              {dados.itens.length === 0 ? (
                <EstadoVazio titulo="Nenhum jogo encontrado">
                  <p className="mb-3">Tente alterar a pesquisa ou limpar os filtros selecionados.</p>
                  {temFiltrosAtivos && (
                    <button type="button" className="btn btn-outline-primary" onClick={limparFiltros}>
                      Limpar filtros
                    </button>
                  )}
                </EstadoVazio>
              ) : (
                <div className={atualizando ? 'rg-atualizando' : ''} aria-busy={atualizando}>
                  <div className="row g-3 g-xl-4">
                    {dados.itens.map((jogo) => (
                      <div key={jogo.id} className="col-12 col-md-6 col-xl-4">
                        <CardJogo jogo={jogo} />
                      </div>
                    ))}
                  </div>

                  <Paginacao
                    pagina={dados.pagina}
                    totalPaginas={dados.totalPaginas}
                    aoMudar={mudarPagina}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  )
}

export default Catalogo
