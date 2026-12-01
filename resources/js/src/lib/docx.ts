import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx'
import { SITE } from '../config'
import { paresGrupo, type DatosGrupo } from './grupo'
import type { Bloque, Celda, Informe } from './informe'

const AZUL = '1E3A8A'
const BORDE = 'CBD5E1'
const ANCHO_TABLA = 9360

function textoCelda(valor: Celda): string {
  if (valor == null) return '—'
  return typeof valor === 'number' ? String(Number(valor.toPrecision(8))) : valor
}

function crearTabla(filas: Celda[][], cabecera?: string[]): Table {
  const cantidadColumnas = Math.max(1, cabecera?.length ?? 2, ...filas.map((fila) => fila.length))
  const anchoColumna = Math.floor(ANCHO_TABLA / cantidadColumnas)
  const contenido = cabecera ? [[...cabecera], ...filas] : filas
  const rows = contenido.map((fila, indice) => {
    const esCabecera = Boolean(cabecera && indice === 0)
    const celdas = Array.from({ length: cantidadColumnas }, (_, columna) => {
      const texto = textoCelda(fila[columna] ?? null)
      return new TableCell({
        width: { size: anchoColumna, type: WidthType.DXA },
        shading: esCabecera ? { fill: AZUL, type: ShadingType.CLEAR } : undefined,
        children: [
          new Paragraph({
            children: [new TextRun({ text: texto, bold: esCabecera, color: esCabecera ? 'FFFFFF' : '243247', size: cantidadColumnas > 9 ? 14 : 18 })],
          }),
        ],
      })
    })
    return new TableRow({ tableHeader: esCabecera, children: celdas })
  })

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: Array.from({ length: cantidadColumnas }, () => anchoColumna),
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: BORDE },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDE },
      left: { style: BorderStyle.SINGLE, size: 4, color: BORDE },
      right: { style: BorderStyle.SINGLE, size: 4, color: BORDE },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 3, color: BORDE },
      insideVertical: { style: BorderStyle.SINGLE, size: 3, color: BORDE },
    },
    rows,
  })
}

function datosImagen(dataUrl: string): Uint8Array {
  const contenido = dataUrl.slice(dataUrl.indexOf(',') + 1)
  const bytes = atob(contenido)
  return Uint8Array.from(bytes, (caracter) => caracter.charCodeAt(0))
}

function tituloSeccion(texto: string): Paragraph {
  return new Paragraph({
    text: texto,
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 260, after: 100 },
    run: { bold: true, color: AZUL, size: 26 },
  })
}

function agregarBloque(bloque: Bloque): (Paragraph | Table)[] {
  switch (bloque.tipo) {
    case 'titulo':
      return [tituloSeccion(bloque.texto)]
    case 'texto':
      return bloque.texto
        .split(/\n+/)
        .filter((linea) => linea.trim() !== '')
        .map((linea) => new Paragraph({ text: linea.trim(), spacing: { after: 100 }, widowControl: true }))
    case 'pares':
      return [
        new Paragraph({ text: bloque.titulo, heading: HeadingLevel.HEADING_2, spacing: { before: 160, after: 80 } }),
        crearTabla(bloque.filas.map(([etiqueta, valor]) => [etiqueta, valor])),
      ]
    case 'tabla':
      return [
        new Paragraph({ text: bloque.titulo, heading: HeadingLevel.HEADING_2, spacing: { before: 160, after: 80 } }),
        crearTabla(bloque.filas, bloque.cabecera),
      ]
    case 'imagen': {
      const ancho = 560
      const alto = Math.min(360, Math.round(ancho / Math.max(bloque.aspecto, 0.7)))
      return [
        ...(bloque.titulo ? [new Paragraph({ text: bloque.titulo, alignment: AlignmentType.CENTER, spacing: { before: 140, after: 60 } })] : []),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 60, after: 160 },
          children: [new ImageRun({ type: 'png', data: datosImagen(bloque.dataUrl), transformation: { width: ancho, height: alto } })],
        }),
      ]
    }
  }
}

export async function generarDOCX(informe: Informe, grupo: DatosGrupo): Promise<void> {
  const cuerpo: (Paragraph | Table)[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 40 },
      children: [new TextRun({ text: 'UNIVERSIDAD TECNOLÓGICA NACIONAL', bold: true, color: AZUL, size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 220 },
      children: [new TextRun({ text: 'FACULTAD REGIONAL RESISTENCIA · FÍSICA II', color: '475569', size: 18 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.TITLE,
      spacing: { after: 80 },
      children: [new TextRun({ text: `TRABAJO DE LABORATORIO Nº ${informe.numero}`, bold: true, color: AZUL, size: 32 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 220 },
      children: [new TextRun({ text: informe.tema, bold: true, size: 24 })],
    }),
    crearTabla(paresGrupo(grupo).map(([etiqueta, valor]) => [etiqueta, valor])),
    new Paragraph({ text: '', spacing: { after: 100 } }),
    ...informe.bloques.flatMap(agregarBloque),
  ]

  const documento = new Document({
    creator: SITE.titulo,
    title: `Trabajo de Laboratorio Nº ${informe.numero} · ${informe.tema}`,
    subject: 'Informe editable de laboratorio de Física II',
    sections: [{
      properties: { page: { margin: { top: 720, right: 900, bottom: 720, left: 900 } } },
      children: cuerpo,
    }],
  })
  const archivo = await Packer.toBlob(documento)
  const url = URL.createObjectURL(archivo)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = `${informe.archivo}.docx`
  enlace.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
