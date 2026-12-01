import { useMemo } from 'react'
import { fmt } from '../lib/num'
import { evaluar, type Columna, type FilaTexto } from '../lib/tabla'

// Tabla editable: columnas cargadas (inputs) y calculadas (grises). En el celular se desplaza horizontalmente.
export function TablaDatos({
  columnas,
  filas,
  onChange,
  etiquetaFila = (i) => String(i + 1),
  tituloFila = 'Nº',
  editableFilas = false,
  minFilas = 1,
  nuevaFila = () => ({}),
}: {
  columnas: Columna[]
  filas: FilaTexto[]
  onChange: (f: FilaTexto[]) => void
  etiquetaFila?: (i: number) => string
  tituloFila?: string
  editableFilas?: boolean
  minFilas?: number
  nuevaFila?: (filas: FilaTexto[]) => FilaTexto
}) {
  const calculadas = useMemo(() => evaluar(columnas, filas), [columnas, filas])

  const setCelda = (i: number, key: string, v: string) => {
    onChange(filas.map((f, j) => (j === i ? { ...f, [key]: v } : f)))
  }

  return (
    <div>
      <div
        className="-mx-4 overflow-x-auto px-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-utn-600 sm:mx-0 sm:px-0"
        role="region"
        aria-label={`${tituloFila}: tabla desplazable horizontalmente`}
        tabIndex={0}
      >
        <table className="min-w-full border-separate border-spacing-0 text-sm">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 border-b border-r border-slate-200 bg-slate-100 px-2 py-2 text-left font-semibold text-slate-600 shadow-[3px_0_4px_-2px_rgba(15,23,42,0.15)]">
                {tituloFila}
              </th>
              {columnas.map((c) => (
                <th
                  key={c.key}
                  className={`whitespace-nowrap border-b border-slate-200 px-2 py-2 text-center font-semibold ${
                    c.calc ? 'bg-slate-100 text-slate-500' : 'bg-utn-50 text-utn-800'
                  }`}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map((f, i) => (
              <tr key={i}>
                <td className="sticky left-0 z-10 border-b border-r border-slate-100 border-r-slate-200 bg-white px-2 py-1 font-medium text-slate-500 shadow-[3px_0_4px_-2px_rgba(15,23,42,0.15)]">
                  {etiquetaFila(i)}
                </td>
                {columnas.map((c) =>
                  c.calc ? (
                    <td key={c.key} className="border-b border-slate-100 bg-slate-50 px-2 py-1 text-center tabular-nums text-slate-600">
                      {fmt(calculadas[i][c.key], c.dec ?? 3)}
                    </td>
                  ) : (
                    <td key={c.key} className="border-b border-slate-100 px-1 py-1">
                      <input
                        // El teclado decimal del iPhone no tiene "−": las columnas que pueden ser negativas usan el de texto
                        inputMode={c.negativo ? 'text' : 'decimal'}
                        autoComplete="off"
                        value={f[c.key] ?? ''}
                        onChange={(e) => setCelda(i, c.key, e.target.value)}
                        aria-label={`${c.label}, fila ${etiquetaFila(i)}`}
                        className="min-h-11 w-[5.5rem] rounded-md border border-slate-300 px-2 py-1.5 text-center text-base tabular-nums focus:border-utn-600 focus:outline-none focus:ring-2 focus:ring-utn-100"
                      />
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {columnas.length >= 4 && (
        <p className="mt-1 text-xs text-slate-500 sm:hidden">Deslizá la tabla horizontalmente para ver las demás columnas.</p>
      )}
      {editableFilas && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => onChange([...filas, nuevaFila(filas)])}
            className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:border-utn-600"
          >
            + Agregar fila
          </button>
          <button
            type="button"
            disabled={filas.length <= minFilas}
            onClick={() => onChange(filas.slice(0, -1))}
            className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium hover:border-red-400 disabled:opacity-40"
          >
            − Quitar última
          </button>
        </div>
      )}
    </div>
  )
}
