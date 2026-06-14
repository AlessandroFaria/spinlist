import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { List, Record } from '../../types'

export default function ListaPublica() {
  const { token } = useParams<{ token: string }>()
  const [list, setList] = useState<List | null>(null)
  const [records, setRecords] = useState<Record[]>([])
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!token) return
    supabase
      .from('lists')
      .select('*')
      .eq('share_token', token)
      .eq('is_public', true)
      .single()
      .then(async ({ data }) => {
        if (!data) { setNotFound(true); setLoading(false); return }
        setList(data)
        const { data: lr } = await supabase
          .from('list_records')
          .select('record_id')
          .eq('list_id', data.id)
        const ids = (lr ?? []).map((r: { record_id: string }) => r.record_id)
        if (ids.length > 0) {
          const { data: recs } = await supabase.from('records').select('*').in('id', ids)
          setRecords(recs ?? [])
        }
        setLoading(false)
      })
  }, [token])

  if (loading) return <div className="min-h-dvh bg-[#0f0f0f] flex items-center justify-center"><div className="w-8 h-8 border-2 border-[#C8F53C] border-t-transparent rounded-full animate-spin" /></div>
  if (notFound) return <div className="min-h-dvh bg-[#0f0f0f] flex items-center justify-center text-[#888]">Lista não encontrada.</div>

  return (
    <div className="min-h-dvh bg-[#0f0f0f] pb-8">
      <header className="px-4 pt-12 pb-4">
        <h1 className="text-2xl font-bold text-[#f5f5f5]">{list?.name}</h1>
        <p className="text-[#888] text-sm mt-1">{records.length} disco{records.length !== 1 ? 's' : ''}</p>
      </header>

      <ul className="px-4 grid grid-cols-2 gap-3">
        {records.map(record => (
          <li key={record.id} className="bg-[#1a1a1a] rounded-xl overflow-hidden">
            {record.cover_url ? (
              <img src={record.cover_url} alt={record.album} className="w-full aspect-square object-cover" />
            ) : (
              <div className="w-full aspect-square bg-[#2a2a2a] flex items-center justify-center">
                <span className="text-[#555] text-4xl">♪</span>
              </div>
            )}
            <div className="p-3">
              <p className="text-[#f5f5f5] font-semibold text-sm leading-tight truncate">{record.album}</p>
              <p className="text-[#888] text-xs truncate mt-0.5">{record.artist}</p>
            </div>
          </li>
        ))}
      </ul>

      <div className="mx-4 mt-8 bg-[#1a1a1a] rounded-xl p-4 flex items-center justify-between">
        <p className="text-[#888] text-sm">Crie sua lista no Spinlist</p>
        <Link to="/" className="text-[#C8F53C] text-sm font-medium">Começar →</Link>
      </div>
    </div>
  )
}
