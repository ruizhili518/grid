import { useState } from 'react'
import { RevoGrid, type ColumnRegular } from '@revolist/react-datagrid'

const COLUMN_COUNT = 1000
const ROW_COUNT = 200

function columnName(index: number) {
  let current = index
  let name = ''
  do {
    name = String.fromCharCode(65 + (current % 26)) + name
    current = Math.floor(current / 26) - 1
  } while (current >= 0)
  return name
}

const columns: ColumnRegular[] = Array.from({ length: COLUMN_COUNT }, (_, index) => ({
  prop: String(index),
  name: columnName(index),
}))

const initialSource = Array.from({ length: ROW_COUNT }, () => ({}))

export default function App() {
  const [source] = useState(initialSource)

  return (
    <RevoGrid
      columns={columns}
      source={source}
      theme="default"
      resize
      range
      rowHeaders
      style={{ height: '100%' }}
    />
  )
}
