import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'

export default function Cadastro() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ display_name: '', username: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
    })

    if (signUpError || !data.user) {
      setError(signUpError?.message ?? 'Erro ao criar conta')
      setLoading(false)
      return
    }

    const { error: profileError } = await supabase.from('profiles').insert({
      id: data.user.id,
      username: form.username.toLowerCase(),
      display_name: form.display_name,
    })

    if (profileError) {
      setError(profileError.message)
      setLoading(false)
      return
    }

    navigate('/colecao')
  }

  return (
    <div className="min-h-dvh bg-[#0f0f0f] flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <h1 className="text-4xl font-extrabold text-[#C8F53C] mb-1 tracking-tight">Criar conta</h1>
        <p className="text-[#888] mb-8">Bem-vindo ao Spinlist.</p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            name="display_name"
            type="text"
            placeholder="Nome de exibição"
            value={form.display_name}
            onChange={handleChange}
            required
            className="bg-[#1a1a1a] text-[#f5f5f5] rounded-xl px-4 py-3 outline-none border border-transparent focus:border-[#C8F53C] transition placeholder-[#888]"
          />
          <input
            name="username"
            type="text"
            placeholder="Username (ex: alefaria)"
            value={form.username}
            onChange={handleChange}
            required
            pattern="[a-z0-9_]+"
            className="bg-[#1a1a1a] text-[#f5f5f5] rounded-xl px-4 py-3 outline-none border border-transparent focus:border-[#C8F53C] transition placeholder-[#888]"
          />
          <input
            name="email"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={handleChange}
            required
            className="bg-[#1a1a1a] text-[#f5f5f5] rounded-xl px-4 py-3 outline-none border border-transparent focus:border-[#C8F53C] transition placeholder-[#888]"
          />
          <input
            name="password"
            type="password"
            placeholder="Senha (mín. 6 caracteres)"
            value={form.password}
            onChange={handleChange}
            required
            minLength={6}
            className="bg-[#1a1a1a] text-[#f5f5f5] rounded-xl px-4 py-3 outline-none border border-transparent focus:border-[#C8F53C] transition placeholder-[#888]"
          />
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="bg-[#C8F53C] text-[#0f0f0f] font-bold rounded-xl py-3 mt-2 disabled:opacity-50 transition"
          >
            {loading ? 'Criando...' : 'Criar conta'}
          </button>
        </form>

        <p className="text-center text-[#888] mt-6 text-sm">
          Já tem conta?{' '}
          <Link to="/" className="text-[#C8F53C] font-medium">Entrar</Link>
        </p>
      </div>
    </div>
  )
}
