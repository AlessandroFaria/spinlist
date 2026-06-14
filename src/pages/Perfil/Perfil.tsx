import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import BottomNav from '../../components/BottomNav'
import type { Profile } from '../../types'

export default function Perfil() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [form, setForm] = useState({ display_name: '', username: '' })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (!user) return
    supabase.from('profiles').select('*').eq('id', user.id).single().then(({ data }) => {
      if (data) { setProfile(data); setForm({ display_name: data.display_name, username: data.username }) }
    })
  }, [user])

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setSaving(true)
    await supabase.from('profiles').update(form).eq('id', user.id)
    setMessage('Perfil atualizado!')
    setSaving(false)
    setTimeout(() => setMessage(''), 2000)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
  }

  return (
    <div className="min-h-dvh bg-[#0f0f0f] pb-20">
      <header className="px-4 pt-12 pb-4">
        <h1 className="text-2xl font-bold text-[#f5f5f5]">Perfil</h1>
      </header>

      {profile && (
        <form onSubmit={handleSave} className="px-4 flex flex-col gap-4">
          <input
            type="text"
            placeholder="Nome de exibição"
            value={form.display_name}
            onChange={e => setForm(f => ({ ...f, display_name: e.target.value }))}
            required
            className="bg-[#1a1a1a] text-[#f5f5f5] rounded-xl px-4 py-3 outline-none border border-transparent focus:border-[#C8F53C] transition placeholder-[#888]"
          />
          <input
            type="text"
            placeholder="Username"
            value={form.username}
            onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
            required
            className="bg-[#1a1a1a] text-[#f5f5f5] rounded-xl px-4 py-3 outline-none border border-transparent focus:border-[#C8F53C] transition placeholder-[#888]"
          />
          {message && <p className="text-[#C8F53C] text-sm">{message}</p>}
          <button
            type="submit"
            disabled={saving}
            className="bg-[#C8F53C] text-[#0f0f0f] font-bold rounded-xl py-3 disabled:opacity-50"
          >
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </form>
      )}

      <div className="px-4 mt-8">
        <button
          onClick={handleLogout}
          className="w-full bg-[#1a1a1a] border border-[#2a2a2a] text-[#888] rounded-xl py-3 font-medium"
        >
          Sair
        </button>
      </div>

      <BottomNav />
    </div>
  )
}
