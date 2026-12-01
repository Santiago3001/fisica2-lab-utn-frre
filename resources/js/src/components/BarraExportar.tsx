import { useState } from 'react'
import { useGrupo } from '../lib/grupo'
import type { Informe } from '../lib/informe'

// Los exportadores toman una copia de los datos y gráficos visibles al momento del clic.
export function BarraExportar({ armar, onReiniciar }: { armar: () => Informe; onReiniciar: () => void }) {
  const [grupo] = useGrupo()
  const [ocupado, setOcupado] = useState(false)

  const exportar = async (formato: 'docx' | 'excel') => {
    setOcupado(true)
    try {
      const informe = armar()
      if (formato === 'docx') await (await import('../lib/docx')).generarDOCX(informe, grupo)
      else await (await import('../lib/excel')).generarExcel(informe)
    } catch (err) {
      console.error(err)
      alert('No se pudo generar el archivo. Intentá de nuevo.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:rounded-2xl sm:border sm:shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => exportar('docx')}
          disabled={ocupado}
          className="min-h-11 flex-1 rounded-xl bg-utn-700 px-4 py-2.5 font-semibold text-white hover:bg-utn-800 disabled:opacity-60 sm:flex-none"
        >
          📄 Informe Word (.docx)
        </button>
        <button
          type="button"
          onClick={() => exportar('excel')}
          disabled={ocupado}
          className="min-h-11 flex-1 rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 sm:flex-none"
        >
          📊 Exportar datos Excel
        </button>
        <button
          type="button"
          onClick={() => {
            if (confirm('¿Borrar todas las mediciones de este laboratorio? No se puede deshacer.')) onReiniciar()
          }}
          className="ml-auto hidden rounded-xl px-3 py-2.5 text-sm text-slate-500 hover:text-red-600 sm:block"
        >
          Borrar mediciones
        </button>
      </div>
      <p className="mt-2 text-xs text-slate-500">
        Las mediciones se comparten con el grupo y vencen luego de 12 horas sin actividad. Descargá los archivos para entregarlos.
      </p>
      <button
        type="button"
        onClick={() => {
          if (confirm('¿Borrar todas las mediciones de este laboratorio? No se puede deshacer.')) onReiniciar()
        }}
        className="mt-1 min-h-11 w-full text-center text-xs text-slate-400 sm:hidden"
      >
        Borrar mediciones
      </button>
    </div>
  )
}
