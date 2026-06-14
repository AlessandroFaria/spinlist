import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import BottomNav from '../../components/BottomNav'
import type { List } from '../../types'

export default function Listas() {
  const { user } = useAuth()
  const [lists, setLists] = useState<List[]>([])
  const [loading, setLoading] = useState(true)
  const [newListName, setNewListName] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!user) return
    supabase
      .from('lists')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data }) => { setLists(data ?? []); setLoading(false) })
  }, [user])

  async function createList(e: React.FormEvent) {
    e.preventDefault()
    if (!user || !newListName.trim()) return
    setCreating(true)
    const { data } = await supabase
      .from('lists')
      .insert({ user_id: user.id, name: newListName.trim() })
      .select()
      .single()
    if (data) setLists(l => [data, ...l])
    setNewListName('')
    setCreating(false)
  }

  function shareUrl(token: string) {
    return `${window.location.origin}/lista/${token}`
  }

  return (
    <div className="min-h-dvh bg-[#0f0f0f] pb-20">
      <header className="px-4 pt-12 pb-4">
        <h1 className="text-2xl font-bold text-[#f5f5f5]">Listas</h1>
      </header>

      <form onSubmit={createList} className="px-4 flex gap-2 mb-6">
        <input
          type="text"
          placeholder="Nome da nova lista..."
          value={newListName}
          onChange={e => setNewListName(e.target.value)}
          required
          className="flex-1 bg-[#1a1a1a] text-[#f5f5f5] rounded-xl px-4 py-3 outline-none border border-transparent focus:border-[#C8F53C] transition placeholder-[#888]"
        />
        <button type="submit" disabled={creating} className="bg-[#C8F53C] text-[#0f0f0f] font-bold rounded-xl px-4">
          +
        </button>
      </form>

      {loading ? (
        <div className="flex justify-center pt-10">
          <div className="w-8 h-8 border-2 border-[#C8F53C] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : lists.length === 0 ? (
        <p className="text-center text-[#888] pt-10">Nenhuma lista ainda.</p>
      ) : (
        <ul className="px-4 flex flex-col gap-3">
          {lists.map(list => (
            <li key={list.id} className="bg-[#1a1a1a] rounded-xl p-4 flex items-center justify-between">
              <div>
                <p className="text-[#f5f5f5] font-semibold">{list.name}</p>
                <p className="text-[#888] text-xs mt-0.5">{list.is_public ? 'Pública' : 'Privada'}</p>
              </div>
              {list.is_public && (
                <button
                  onClick={() => navigator.clipboard.writeText(shareUrl(list.share_token))}
                  className="text-[#C8F53C] text-xs border border-[#C8F53C] rounded-lg px-3 py-1"
                >
                  Copiar link
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <BottomNav />
    </div>
  )
}
