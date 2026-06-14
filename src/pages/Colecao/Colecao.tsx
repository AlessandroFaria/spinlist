import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import BottomNav from '../../components/BottomNav'
import type { Record } from '../../types'

export default function Colecao() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [records, setRecords] = useState<Record[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    supabase
      .from('records')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        setRecords(data ?? [])
        setLoading(false)
      })
  }, [user])

  return (
    <div className="min-h-dvh bg-[#0f0f0f] pb-20">
      <header className="px-4 pt-12 pb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[#f5f5f5]">Minha Coleção</h1>
      </header>

      {loading ? (
        <div className="flex justify-center pt-20">
          <div className="w-8 h-8 border-2 border-[#C8F53C] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : records.length === 0 ? (
        <div className="flex flex-col items-center justify-center pt-24 px-6 text-center">
          <p className="text-[#888] text-lg">Sua coleção está vazia.</p>
          <p className="text-[#555] text-sm mt-2">Toque em + para adicionar seu primeiro disco.</p>
        </div>
      ) : (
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
                {record.rating && (
                  <p className="text-[#C8F53C] text-xs mt-1">{'★'.repeat(Math.floor(record.rating))}{record.rating % 1 ? '½' : ''}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <button
        onClick={() => navigate('/adicionar')}
        className="fixed bottom-20 right-4 w-14 h-14 bg-[#C8F53C] text-[#0f0f0f] rounded-full text-3xl font-bold flex items-center justify-center shadow-lg"
        aria-label="Adicionar disco"
      >
        +
      </button>

      <BottomNav />
    </div>
  )
}
