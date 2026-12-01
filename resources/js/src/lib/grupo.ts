import { useStoredState } from './storage'

export type DatosGrupo = {
  carrera: string
  carreraOtra?: string
  comision: string
  grupo: string
  docente: string
  integrantes: string
  fecha: string
}

export const CARRERAS = ['Ingeniería en Sistemas de Información', 'Ingeniería Electromecánica', 'Ingeniería Química', 'Otro']
// Nombre corto para la lista desplegable (en el celular el nombre completo no entra); el informe usa el completo
export const CARRERA_CORTA: Record<string, string> = {
  'Ingeniería en Sistemas de Información': 'Ing. en Sistemas de Información',
  'Ingeniería Electromecánica': 'Ing. Electromecánica',
  'Ingeniería Química': 'Ing. Química',
  Otro: 'Otro…',
}

const hoy = () => new Date().toISOString().slice(0, 10)

export const grupoVacio = (): DatosGrupo => ({
  carrera: '',
  comision: '',
  grupo: '',
  docente: '',
  integrantes: '',
  fecha: hoy(),
})

export function useGrupo() {
  return useStoredState<DatosGrupo>('fisica2:grupo', grupoVacio)
}

export function grupoCompleto(g: DatosGrupo) {
  const carreraCompleta = g.carrera === 'Otro' ? (g.carreraOtra ?? '').trim() : g.carrera.trim()
  return [carreraCompleta, g.comision, g.grupo, g.docente].every((v) => v.trim() !== '')
}

export function nombreCarrera(g: DatosGrupo) {
  return g.carrera === 'Otro' ? (g.carreraOtra ?? '').trim() || 'Otro' : g.carrera
}

export function paresGrupo(g: DatosGrupo): [string, string][] {
  const fecha = g.fecha ? g.fecha.split('-').reverse().join('/') : ''
  return [
    ['Carrera', nombreCarrera(g)],
    ['Comisión', g.comision],
    ['Grupo', g.grupo],
    ['Docente', g.docente],
    ['Fecha', fecha],
    ['Integrantes', g.integrantes.split('\n').map((s) => s.trim()).filter(Boolean).join(', ')],
  ]
}
