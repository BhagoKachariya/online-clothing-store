export interface SizeRow {
  size: string
  bust: string
  waist: string
  hips: string
  fit: string
}

export const SIZE_ROWS: SizeRow[] = [
  { size: 'XS', bust: '30–32"', waist: '24–26"', hips: '34–36"', fit: 'Fits like an XS' },
  { size: 'S', bust: '32–34"', waist: '26–28"', hips: '36–38"', fit: 'Fits like an S' },
  { size: 'M', bust: '34–36"', waist: '28–30"', hips: '38–40"', fit: 'True to size' },
  { size: 'L', bust: '36–38"', waist: '30–32"', hips: '40–42"', fit: 'Fits like an L' },
  { size: 'XL', bust: '38–40"', waist: '32–34"', hips: '42–44"', fit: 'Fits like an XL' },
]
