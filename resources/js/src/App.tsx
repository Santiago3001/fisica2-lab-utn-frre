import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import { grupoCompleto, useGrupo } from './lib/grupo'
import DatosGrupo from './pages/DatosGrupo'
import Inicio from './pages/Inicio'
import { codigoActivo, iniciarSincronizacion, recuperarSesionActiva } from './lib/sync'
const Lab1 = lazy(() => import('./labs/Lab1'))
const Lab3 = lazy(() => import('./labs/Lab3'))
const Lab4 = lazy(() => import('./labs/Lab4'))

// Antes de entrar a un laboratorio hay que cargar Carrera, Comisión, Grupo y Docente.
function ConGrupo({ children }: { children: ReactNode }) {
  const [g] = useGrupo()
  const { pathname } = useLocation()
  if (!grupoCompleto(g)) return <Navigate to={`/grupo?volver=${encodeURIComponent(pathname)}`} replace />
  return children
}

export default function App() {
  const [estadoInicio, setEstadoInicio] = useState<'cargando' | 'listo' | 'error'>('cargando')
  const [intentoRecuperacion, setIntentoRecuperacion] = useState(0)

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => undefined)
    }

    let cancelado = false
    const detener = iniciarSincronizacion()
    const alExpirar = () => { window.location.hash = '#/' }
    window.addEventListener('fisica2:sesion-expirada', alExpirar)

    const recuperar = async () => {
      setEstadoInicio('cargando')
      const habiaCodigo = Boolean(codigoActivo())
      const recuperada = await recuperarSesionActiva()
      if (cancelado) return

      if (habiaCodigo && codigoActivo() && !recuperada) {
        setEstadoInicio('error')
        return
      }
      if (habiaCodigo && !codigoActivo()) window.location.hash = '#/'
      setEstadoInicio('listo')
    }

    void recuperar()
    return () => {
      cancelado = true
      detener()
      window.removeEventListener('fisica2:sesion-expirada', alExpirar)
    }
  }, [intentoRecuperacion])

  return (
    <HashRouter>
      <Layout>
        {estadoInicio !== 'listo' ? (
          <div className="mx-auto max-w-xl rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-slate-200">
            {estadoInicio === 'cargando' ? (
              <p className="py-8 text-slate-600">Recuperando la sesión del grupo…</p>
            ) : (
              <>
                <h1 className="text-lg font-bold text-slate-900">No pudimos recuperar el laboratorio</h1>
                <p className="mt-2 text-slate-600">El código sigue guardado en esta pestaña. Revisá la conexión e intentá nuevamente.</p>
                <button type="button" onClick={() => setIntentoRecuperacion((actual) => actual + 1)} className="mt-5 min-h-11 rounded-xl bg-utn-700 px-5 py-2.5 font-semibold text-white hover:bg-utn-800">
                  Reintentar
                </button>
              </>
            )}
          </div>
        ) : (
          <Suspense fallback={<div className="py-20 text-center text-slate-500">Cargando…</div>}>
            <Routes>
              <Route path="/" element={<Inicio />} />
              <Route path="/grupo" element={<DatosGrupo />} />
              <Route path="/lab/1" element={<ConGrupo><Lab1 /></ConGrupo>} />
              <Route path="/lab/3" element={<ConGrupo><Lab3 /></ConGrupo>} />
              <Route path="/lab/4" element={<ConGrupo><Lab4 /></ConGrupo>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        )}
      </Layout>
    </HashRouter>
  )
}
