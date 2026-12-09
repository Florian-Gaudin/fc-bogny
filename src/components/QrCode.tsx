import { useMemo } from 'react'
import { qrPath } from './qr'

interface QrCodeProps {
  value: string
  /** Description lue par les lecteurs d'écran. */
  label: string
  className?: string
  color?: string
}

/** QR code en SVG : net à toutes les tailles, imprimable. */
export function QrCode({ value, label, className, color = '#000000' }: QrCodeProps) {
  const { size, path } = useMemo(() => qrPath(value), [value])
  const margin = 2
  const box = size + margin * 2
  return (
    <svg className={className} viewBox={`${-margin} ${-margin} ${box} ${box}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x={-margin} y={-margin} width={box} height={box} fill="#ffffff" />
      <path d={path} fill={color} />
    </svg>
  )
}
