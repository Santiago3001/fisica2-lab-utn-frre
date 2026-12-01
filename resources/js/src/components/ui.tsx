import type { ReactNode } from 'react'

export function Seccion({
  titulo,
  icono,
  abierta = false,
  children,
}: {
  titulo: string
  icono?: string
  abierta?: boolean
  children: ReactNode
}) {
  return (
    <details open={abierta} className="group rounded-2xl border border-slate-200 bg-white shadow-sm">
      <summary className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
        {icono && <span className="text-xl" aria-hidden>{icono}</span>}
        <span className="flex-1 font-semibold text-slate-800">{titulo}</span>
        <span className="chevron text-slate-400 transition-transform">▶</span>
      </summary>
      <div className="border-t border-slate-100 px-4 pb-5 pt-4 sm:px-5">{children}</div>
    </details>
  )
}

export function Tarjeta({ titulo, children, className = '' }: { titulo?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      {titulo && <h2 className="mb-3 text-lg font-semibold text-slate-800">{titulo}</h2>}
      {children}
    </section>
  )
}

export function Prosa({ children }: { children: ReactNode }) {
  return <div className="space-y-3 leading-relaxed text-slate-700 [&_li]:ml-5 [&_ol]:list-decimal [&_ul]:list-disc">{children}</div>
}

export function Figura({ src, pie, className = '' }: { src: string; pie: string; className?: string }) {
  return (
    <figure className={`my-3 ${className}`}>
      <img
        src={`/figuras/${src}`}
        alt={pie}
        loading="lazy"
        className="mx-auto max-h-80 w-auto max-w-full rounded-lg border border-slate-200 bg-white"
      />
      <figcaption className="mt-1 text-center text-sm text-slate-500">{pie}</figcaption>
    </figure>
  )
}

export function Aviso({ children, tipo = 'info' }: { children: ReactNode; tipo?: 'info' | 'alerta' }) {
  const estilo = tipo === 'alerta' ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-utn-100 bg-utn-50 text-utn-800'
  return <div className={`rounded-xl border px-4 py-3 text-sm ${estilo}`}>{children}</div>
}

export function CampoNumero({
  label,
  unidad,
  valor,
  onChange,
  placeholder,
  negativo = false,
}: {
  label: string
  unidad?: string
  valor: string
  onChange: (v: string) => void
  placeholder?: string
  negativo?: boolean
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-600">{label}</span>
      <div className="flex items-center gap-2">
        <input
          inputMode={negativo ? 'text' : 'decimal'}
          autoComplete="off"
          value={valor}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className="min-h-11 w-full min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-utn-600 focus:outline-none focus:ring-2 focus:ring-utn-100"
        />
        {unidad && <span className="shrink-0 text-sm text-slate-500">{unidad}</span>}
      </div>
    </label>
  )
}

export function Dato({ label, valor, destacado = false }: { label: ReactNode; valor: string; destacado?: boolean }) {
  return (
    <div className={`rounded-xl px-3 py-2.5 ${destacado ? 'bg-utn-700 text-white' : 'bg-slate-50'}`}>
      <div className={`text-xs ${destacado ? 'text-utn-100' : 'text-slate-500'}`}>{label}</div>
      <div className="text-lg font-semibold tabular-nums">{valor.startsWith('—') ? '—' : valor}</div>
    </div>
  )
}

export function Chips<T extends string>({
  opciones,
  valor,
  onChange,
}: {
  opciones: { id: T; label: string }[]
  valor: T
  onChange: (v: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {opciones.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={`min-h-11 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
            valor === o.id ? 'border-utn-700 bg-utn-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:border-utn-600'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function AreaTexto({
  label,
  valor,
  onChange,
  filas = 3,
}: {
  label: string
  valor: string
  onChange: (v: string) => void
  filas?: number
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <textarea
        rows={filas}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-utn-600 focus:outline-none focus:ring-2 focus:ring-utn-100"
      />
    </label>
  )
}
