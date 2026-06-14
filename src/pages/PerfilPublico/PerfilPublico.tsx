import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import type { Profile, List } from '../../types'

export default function PerfilPublico() {
  const { username } = useParams<{ username: string }>()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [lists, setLists] = useState<List[]>([])
  const [recordCount, setRecordCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    if (!username) return
    supabase.from('profiles').select('*').eq('username', username).single().then(async ({ data }) => {
      if (!data) { setNotFound(true); setLoading(false); return }
      setProfile(data)
      const [{ data: listsData }, { count }] = await Promise.all([
        supabase.from('lists').select('*').eq('user_id', data.id).eq('is_public', true).order('created_at', { ascending: false }),
        supabase.from('records').select('*', { count: 'exact', head: true }).eq('user_id', data.id),
      ])
      setLists(listsData ?? [])
      setRecordCount(count ?? 0)
      setLoading(false)
    })
  }, [username])

  if (loading) return <div className="min-h-dvh bg-[#0f0f0f] flex items-center justify-center"><div className="w-8 h-8 border-2 border-[#C8F53C] border-t-transparent rounded-full animate-spin" /></div>
  if (notFound) return <div className="min-h-dvh bg-[#0f0f0f] flex items-center justify-center text-[#888]">Usuário não encontrado.</div>

  return (
    <div className="min-h-dvh bg-[#0f0f0f] pb-8">
      <header className="px-4 pt-12 pb-6">
        <h1 className="text-2xl font-bold text-[#f5f5f5]">{profile?.display_name}</h1>
        <p className="text-[#888] text-sm">@{profile?.username}</p>
        <p className="text-[#C8F53C] text-sm mt-2 font-medium">{recordCount} disco{recordCount !== 1 ? 's' : ''}</p>
      </header>

      <div className="px-4">
        <h2 className="text-[#888] text-xs uppercase tracking-wider mb-3">Listas públicas</h2>
        {lists.length === 0 ? (
          <p className="text-[#555] text-sm">Nenhuma lista pública.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {lists.map(list => (
              <li key={list.id}>
                <Link
                  to={`/lista/${list.share_token}`}
                  className="block bg-[#1a1a1a] rounded-xl px-4 py-3 text-[#f5f5f5] font-medium hover:border hover:border-[#C8F53C] transition"
                >
                  {list.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mx-4 mt-10 bg-[#1a1a1a] rounded-xl p-4 flex items-center justify-between">
        <p className="text-[#888] text-sm">Crie sua lista no Spinlist</p>
        <Link to="/" className="text-[#C8F53C] text-sm font-medium">Começar →</Link>
      </div>
    </div>
  )
}
