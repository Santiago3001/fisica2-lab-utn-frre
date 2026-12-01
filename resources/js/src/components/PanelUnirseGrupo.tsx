import { useState, type FormEvent } from 'react'
import { unirseASesion } from '../lib/sync'

export default function PanelUnirseGrupo() {
  const [codigo, setCodigo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')

  const enviar = async (e: FormEvent) => {
    e.preventDefault()
    setOcupado(true)
    setError('')
    try {
      await unirseASesion(codigo)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo recuperar el grupo. Revisá el código e intentá de nuevo.')
      setOcupado(false)
    }
  }

  return (
    <section className="rounded-2xl bg-blue-50 p-4 shadow-sm ring-1 ring-blue-100 sm:p-5">
      <form onSubmit={enviar}>
        <label htmlFor="codigo-grupo-inicio" className="font-semibold text-slate-800">
          ¿Ya empezaron en otro celular o computadora?
        </label>
        <p className="mt-1 text-sm text-slate-600">Ingresá el código del grupo para seguir donde lo dejaron.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            id="codigo-grupo-inicio"
            aria-label="Código del grupo"
            autoCapitalize="characters"
            autoComplete="off"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.toUpperCase())}
            placeholder="XXXX-XXXX-XXXX"
            className="w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-base uppercase tracking-wider focus:border-utn-600 focus:outline-none focus:ring-2 focus:ring-utn-100 sm:flex-1"
          />
          <button
            type="submit"
            disabled={ocupado || codigo.replace(/[^A-Z0-9]/g, '').length < 12}
            className="min-h-11 shrink-0 rounded-xl bg-utn-700 px-4 py-2.5 font-semibold text-white hover:bg-utn-800 disabled:opacity-50"
          >
            {ocupado ? 'Buscando…' : 'Ingresar al grupo'}
          </button>
        </div>
        {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      </form>
    </section>
  )
}
