import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useBarcodeScanner } from '../../hooks/useBarcode'
import { searchByBarcode, searchByQuery } from '../../lib/discogs'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import BottomNav from '../../components/BottomNav'
import type { DiscogsResult } from '../../types'

type Step = 'scan' | 'form'

export default function Adicionar() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const videoRef = useRef<HTMLVideoElement>(null)
  const { startScanning, stopScanning } = useBarcodeScanner()

  const [step, setStep] = useState<Step>('scan')
  const [scanning, setScanning] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<DiscogsResult[]>([])
  const [form, setForm] = useState({ artist: '', album: '', year: '', label: '', cover_url: '', notes: '', rating: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function startCamera() {
    setScanning(true)
    startScanning(videoRef, handleBarcodeDetected, handleCameraError)
  }

  function handleCameraError() {
    setScanning(false)
    setError('Câmera não disponível. Use a busca manual.')
  }

  async function handleBarcodeDetected(code: string) {
    setScanning(false)
    stopScanning()
    const result = await searchByBarcode(code)
    if (result) fillForm(result)
    else setStep('form')
  }

  async function handleManualSearch(e: React.FormEvent) {
    e.preventDefault()
    const results = await searchByQuery(searchQuery)
    setSearchResults(results)
  }

  function fillForm(result: DiscogsResult) {
    const [artist, album] = result.title.includes(' - ')
      ? result.title.split(' - ', 2)
      : ['', result.title]
    setForm({
      artist,
      album,
      year: result.year?.toString() ?? '',
      label: result.label?.[0] ?? '',
      cover_url: result.cover_image ?? result.thumb ?? '',
      notes: '',
      rating: '',
    })
    setStep('form')
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!user) return
    setSaving(true)
    const { error } = await supabase.from('records').insert({
      user_id: user.id,
      artist: form.artist,
      album: form.album,
      year: form.year ? parseInt(form.year) : null,
      label: form.label || null,
      cover_url: form.cover_url || null,
      notes: form.notes || null,
      rating: form.rating ? parseFloat(form.rating) : null,
    })
    setSaving(false)
    if (error) { setError(error.message); return }
    navigate('/colecao')
  }

  if (step === 'form') {
    return (
      <div className="min-h-dvh bg-[#0f0f0f] pb-20">
        <header className="px-4 pt-12 pb-4 flex items-center gap-3">
          <button onClick={() => setStep('scan')} className="text-[#888]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="text-xl font-bold text-[#f5f5f5]">Adicionar disco</h1>
        </header>

        {form.cover_url && (
          <img src={form.cover_url} alt={form.album} className="w-40 h-40 object-cover rounded-xl mx-auto mb-6" />
        )}

        <form onSubmit={handleSave} className="px-4 flex flex-col gap-4">
          {[
            { name: 'artist', placeholder: 'Artista', required: true },
            { name: 'album', placeholder: 'Álbum', required: true },
            { name: 'year', placeholder: 'Ano', type: 'number' },
            { name: 'label', placeholder: 'Gravadora' },
            { name: 'cover_url', placeholder: 'URL da capa (opcional)' },
          ].map(field => (
            <input
              key={field.name}
              name={field.name}
              type={field.type ?? 'text'}
              placeholder={field.placeholder}
              value={form[field.name as keyof typeof form]}
              onChange={e => setForm(f => ({ ...f, [field.name]: e.target.value }))}
              required={field.required}
              className="bg-[#1a1a1a] text-[#f5f5f5] rounded-xl px-4 py-3 outline-none border border-transparent focus:border-[#C8F53C] transition placeholder-[#888]"
            />
          ))}

          <textarea
            placeholder="Notas (opcional)"
            value={form.notes}
            onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
            rows={3}
            className="bg-[#1a1a1a] text-[#f5f5f5] rounded-xl px-4 py-3 outline-none border border-transparent focus:border-[#C8F53C] transition placeholder-[#888] resize-none"
          />

          <div>
            <label className="text-[#888] text-sm mb-2 block">Nota (0.5 a 5)</label>
            <input
              type="number"
              min="0.5"
              max="5"
              step="0.5"
              placeholder="Ex: 4.5"
              value={form.rating}
              onChange={e => setForm(f => ({ ...f, rating: e.target.value }))}
              className="bg-[#1a1a1a] text-[#f5f5f5] rounded-xl px-4 py-3 outline-none border border-transparent focus:border-[#C8F53C] transition placeholder-[#888] w-full"
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={saving}
            className="bg-[#C8F53C] text-[#0f0f0f] font-bold rounded-xl py-3 disabled:opacity-50"
          >
            {saving ? 'Salvando...' : 'Salvar disco'}
          </button>
        </form>

        <BottomNav />
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-[#0f0f0f] pb-20">
      <header className="px-4 pt-12 pb-4 flex items-center gap-3">
        <button onClick={() => navigate('/colecao')} className="text-[#888]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-6 h-6">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-xl font-bold text-[#f5f5f5]">Adicionar disco</h1>
      </header>

      <div className="px-4 flex flex-col gap-6">
        {scanning ? (
          <div className="relative rounded-2xl overflow-hidden bg-[#1a1a1a] aspect-square">
            <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-48 h-48 border-2 border-[#C8F53C] rounded-lg opacity-60" />
            </div>
            <button
              onClick={() => { stopScanning(); setScanning(false) }}
              className="absolute top-3 right-3 bg-black/60 text-white rounded-full w-8 h-8 flex items-center justify-center"
            >
              ✕
            </button>
          </div>
        ) : (
          <button
            onClick={startCamera}
            className="bg-[#C8F53C] text-[#0f0f0f] font-bold rounded-xl py-4 flex items-center justify-center gap-2"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-5 h-5">
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            Escanear código de barras
          </button>
        )}

        <div>
          <p className="text-[#888] text-sm text-center mb-4">ou busque manualmente</p>
          <form onSubmit={handleManualSearch} className="flex gap-2">
            <input
              type="text"
              placeholder="Artista ou álbum..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="flex-1 bg-[#1a1a1a] text-[#f5f5f5] rounded-xl px-4 py-3 outline-none border border-transparent focus:border-[#C8F53C] transition placeholder-[#888]"
            />
            <button type="submit" className="bg-[#1a1a1a] border border-[#C8F53C] text-[#C8F53C] rounded-xl px-4 font-medium">
              Buscar
            </button>
          </form>
        </div>

        {searchResults.length > 0 && (
          <ul className="flex flex-col gap-2">
            {searchResults.slice(0, 10).map(result => (
              <li key={result.id}>
                <button
                  onClick={() => fillForm(result)}
                  className="w-full bg-[#1a1a1a] rounded-xl p-3 flex items-center gap-3 text-left"
                >
                  {(result.thumb || result.cover_image) && (
                    <img src={result.thumb ?? result.cover_image} alt="" className="w-12 h-12 rounded-lg object-cover" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-[#f5f5f5] text-sm font-medium truncate">{result.title}</p>
                    <p className="text-[#888] text-xs">{result.year}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
      </div>

      <BottomNav />
    </div>
  )
}
