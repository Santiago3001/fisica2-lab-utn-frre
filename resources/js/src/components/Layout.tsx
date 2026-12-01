import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { SITE } from '../config'
import { useEstadoSincronizacion } from '../lib/sync'

function Logo() {
  if (SITE.logo)
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white p-1">
        <img src={`/${SITE.logo}`} alt="Logo UTN" className="h-full w-full object-contain" />
      </span>
    )
  return (
    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-400 text-xl font-bold text-utn-800" aria-hidden>
      ⚡
    </span>
  )
}

function ContadorVisitas() {
  const [total, setTotal] = useState<number | null>(null)

  useEffect(() => {
    let activa = true
    const claveSesion = 'fisica2:visita'
    const esLocal = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname)
    let yaContada = false

    try {
      yaContada = window.sessionStorage.getItem(claveSesion) === '1'
    } catch {
      // El contador sigue funcionando aunque el navegador bloquee sessionStorage.
    }

    const metodo = !yaContada && !esLocal ? 'POST' : 'GET'
    const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content

    fetch('/api/estadisticas/visitas', {
      method: metodo,
      headers: {
        Accept: 'application/json',
        ...(metodo === 'POST' && csrf ? { 'X-CSRF-TOKEN': csrf } : {}),
      },
    })
      .then(async (respuesta) => {
        if (!respuesta.ok) return null
        return (await respuesta.json()) as { visitas?: unknown }
      })
      .then((datos) => {
        if (!activa || typeof datos?.visitas !== 'number' || !Number.isFinite(datos.visitas)) return
        setTotal(datos.visitas)
        if (metodo === 'POST') {
          try {
            window.sessionStorage.setItem(claveSesion, '1')
          } catch {
            // Si el almacenamiento está bloqueado, se conserva el total mostrado.
          }
        }
      })
      .catch(() => {
        // La falla del contador no debe afectar el uso del simulador.
      })

    return () => {
      activa = false
    }
  }, [])

  if (total === null) return null

  return (
    <span className="inline-flex min-h-11 items-center rounded-full bg-white/10 px-3 py-1 text-sm" aria-label={`${total} visitas`}>
      <span aria-hidden="true">👁</span> {total.toLocaleString('es-AR')} visitas
    </span>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { pathname, hash } = useLocation()
  const estadoSync = useEstadoSincronizacion()
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0)
  }, [pathname, hash])

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-utn-700 text-white shadow">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3">
          <Link to="/" className="flex min-w-0 items-center gap-3">
            <Logo />
            <div className="min-w-0">
              <div className="truncate text-base font-bold leading-tight sm:text-lg">{SITE.titulo}</div>
              <div className="truncate text-xs text-utn-100">UTN · FRRe · {SITE.catedra.replace('Cátedra: ', '')}</div>
            </div>
          </Link>
          {pathname !== '/' && (
            <Link to="/" className="ml-auto inline-flex min-h-11 shrink-0 items-center rounded-lg bg-white/10 px-3 py-1.5 text-sm font-medium hover:bg-white/20">
              Inicio
            </Link>
          )}
        </div>
      </header>

      {estadoSync === 'sin-conexion' && (
        <div role="status" className="bg-amber-50 px-4 py-3 text-center text-sm font-medium text-amber-900">
          Sin conexión con el servidor. Los cambios quedan pendientes en esta pestaña y se enviarán cuando vuelva internet.
        </div>
      )}

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>

      <footer className="bg-utn-800 text-utn-100">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-3 px-4 py-5 text-center text-sm sm:flex-row sm:justify-between sm:text-left">
          <div>
            <div className="font-medium text-white">{SITE.facultad}</div>
            <div>{SITE.catedra}</div>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <ContadorVisitas />
          </div>
        </div>
      </footer>
    </div>
  )
}
