# Prompt de inicialização — Spinlist

Cole este prompt no Claude Code para começar o projeto do zero.

---

## Prompt

Vamos construir o **Spinlist**, um PWA para colecionadores de vinil cadastrarem e compartilharem suas coleções. Abaixo está tudo que você precisa saber para começar.

---

### O que é o Spinlist

App mobile-first (PWA instalável no iPhone via Safari) onde o usuário:
1. Cadastra discos de vinil escaneando o código de barras com a câmera
2. Os dados são buscados automaticamente na Discogs API (artista, álbum, ano, gravadora, capa)
3. Organiza os discos em listas
4. Compartilha listas com amigos via link (público ou privado)
5. Dá notas aos discos (0.5 a 5 estrelas, meia estrela, estilo Letterboxd)

---

### Stack

- **React + Vite + TypeScript**
- **Tailwind CSS** para estilo
- **Supabase** para banco de dados e autenticação
- **vite-plugin-pwa** para PWA
- **@zxing/library** para leitura de código de barras via câmera
- **react-router-dom** para navegação
- **Deploy:** pasta `dist` via FTP na Hostinger

---

### Estrutura de pastas esperada

```
spinlist/
├── public/
│   ├── icons/          # ícones PWA 192x192 e 512x512
│   └── manifest.json
├── src/
│   ├── components/     # componentes reutilizáveis
│   ├── pages/          # uma pasta por tela
│   ├── lib/
│   │   ├── supabase.ts # cliente Supabase
│   │   └── discogs.ts  # funções de busca na Discogs API
│   ├── hooks/          # custom hooks (useAuth, useCamera, etc.)
│   ├── types/          # tipos TypeScript
│   └── App.tsx
├── .env
├── vite.config.ts
└── .htaccess           # para deploy na Hostinger
```

---

### Banco de dados (Supabase)

Crie as seguintes tabelas no Supabase antes de começar:

```sql
-- Perfis de usuário
create table profiles (
  id uuid references auth.users primary key,
  username text unique not null,
  display_name text not null,
  created_at timestamp default now()
);

-- Discos
create table records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  discogs_id text,
  artist text not null,
  album text not null,
  year integer,
  label text,
  cover_url text,
  notes text,
  rating numeric(2,1) check (rating >= 0.5 and rating <= 5.0),
  created_at timestamp default now()
);

-- Listas
create table lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  name text not null,
  is_public boolean default true,
  share_token text unique default gen_random_uuid()::text,
  created_at timestamp default now()
);

-- Relação disco ↔ lista
create table list_records (
  list_id uuid references lists(id) on delete cascade,
  record_id uuid references records(id) on delete cascade,
  added_at timestamp default now(),
  primary key (list_id, record_id)
);

-- RLS: usuário só acessa seus próprios dados
alter table profiles enable row level security;
alter table records enable row level security;
alter table lists enable row level security;
alter table list_records enable row level security;

create policy "Usuário vê próprio perfil" on profiles for select using (auth.uid() = id);
create policy "Usuário edita próprio perfil" on profiles for update using (auth.uid() = id);
create policy "Usuário insere próprio perfil" on profiles for insert with check (auth.uid() = id);

create policy "Usuário vê próprios discos" on records for select using (auth.uid() = user_id);
create policy "Usuário insere próprios discos" on records for insert with check (auth.uid() = user_id);
create policy "Usuário edita próprios discos" on records for update using (auth.uid() = user_id);
create policy "Usuário deleta próprios discos" on records for delete using (auth.uid() = user_id);

create policy "Usuário vê próprias listas" on lists for select using (auth.uid() = user_id);
create policy "Listas públicas visíveis por todos" on lists for select using (is_public = true);
create policy "Usuário insere próprias listas" on lists for insert with check (auth.uid() = user_id);
create policy "Usuário edita próprias listas" on lists for update using (auth.uid() = user_id);
create policy "Usuário deleta próprias listas" on lists for delete using (auth.uid() = user_id);
```

---

### Variáveis de ambiente (.env)

```
VITE_SUPABASE_URL=sua_url_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anon
VITE_DISCOGS_USER_AGENT=Spinlist/1.0 +https://spinlist.com.br
```

---

### Discogs API

- Base URL: `https://api.discogs.com`
- Sem autenticação OAuth — buscas públicas funcionam com User-Agent
- Header obrigatório: `User-Agent: Spinlist/1.0 +https://spinlist.com.br`
- Busca por barcode: `GET /database/search?barcode={code}&type=release`
- Busca manual: `GET /database/search?q={query}&type=release`
- Capa: usar campo `cover_image` (preferencial) ou `thumb`
- Rate limit: 60 req/min

```typescript
// src/lib/discogs.ts
export async function searchByBarcode(barcode: string) {
  const res = await fetch(
    `https://api.discogs.com/database/search?barcode=${barcode}&type=release`,
    {
      headers: {
        'User-Agent': import.meta.env.VITE_DISCOGS_USER_AGENT,
      },
    }
  )
  const data = await res.json()
  return data.results?.[0] ?? null
}

export async function searchByQuery(query: string) {
  const res = await fetch(
    `https://api.discogs.com/database/search?q=${encodeURIComponent(query)}&type=release`,
    {
      headers: {
        'User-Agent': import.meta.env.VITE_DISCOGS_USER_AGENT,
      },
    }
  )
  const data = await res.json()
  return data.results ?? []
}
```

---

### Leitor de código de barras (ZXing)

```typescript
// src/hooks/useBarcode.ts
import { BrowserMultiFormatReader } from '@zxing/library'

export function useBarcodeScanner() {
  const reader = new BrowserMultiFormatReader()

  const startScanning = async (
    videoRef: React.RefObject<HTMLVideoElement>,
    onDetected: (code: string) => void,
    onError: () => void
  ) => {
    try {
      await reader.decodeFromVideoDevice(null, videoRef.current!, (result) => {
        if (result) {
          reader.reset()
          onDetected(result.getText())
        }
      })
    } catch {
      onError()
    }
  }

  const stopScanning = () => reader.reset()

  return { startScanning, stopScanning }
}
```

---

### PWA (vite.config.ts)

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Spinlist',
        short_name: 'Spinlist',
        description: 'Sua coleção de vinil, compartilhada com amigos',
        theme_color: '#0f0f0f',
        background_color: '#0f0f0f',
        display: 'standalone',
        start_url: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\.discogs\.com\/.*/i,
            handler: 'NetworkFirst',
          },
        ],
      },
    }),
  ],
})
```

---

### .htaccess (deploy Hostinger)

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>
```

---

### Telas e rotas

| Rota | Tela | Auth |
|---|---|---|
| `/` | Login / Landing | Pública |
| `/cadastro` | Cadastro de conta | Pública |
| `/colecao` | Coleção pessoal | Privada |
| `/adicionar` | Adicionar disco | Privada |
| `/listas` | Gerenciar listas | Privada |
| `/lista/:token` | Lista compartilhada | Pública |
| `/perfil` | Perfil próprio | Privada |
| `/:username` | Perfil público | Pública |

---

### Identidade visual

- **Tema:** escuro, mobile-first, referência visual: Letterboxd
- **Fundo:** `#0f0f0f`
- **Superfície de cards:** `#1a1a1a`
- **Destaque:** `#C8F53C` (verde-limão) para ações primárias e rating
- **Texto primário:** `#f5f5f5`
- **Texto secundário:** `#888888`
- **Fonte:** Inter (Google Fonts)
- **Border radius:** 12px para cards, 8px para botões
- **Bottom nav mobile:** 3 itens — Coleção, Listas, Perfil

---

### Ordem de implementação sugerida

1. Setup do projeto (Vite + React + TS + Tailwind + PWA)
2. Configuração do Supabase (cliente + tipos)
3. Autenticação (login, cadastro, Google OAuth, recuperação de senha)
4. Tela de coleção (listagem de discos)
5. Fluxo de adicionar disco (câmera → barcode → Discogs → formulário → salvar)
6. Listas (criar, editar, adicionar discos)
7. Compartilhamento (página pública via share_token)
8. Perfil público (`/{username}`)
9. Rating (componente de estrelas)
10. Polish: empty states, loading states, error handling, responsividade

---

### Observações importantes

- A câmera só funciona em HTTPS — garantir que o ambiente de desenvolvimento use `vite --https` ou testar direto na Hostinger
- No iOS/Safari, o acesso à câmera exige que o usuário confirme a permissão — tratar o caso de negação com mensagem clara e botão de busca manual
- O campo `share_token` das listas é gerado automaticamente pelo Supabase — nunca expor o `id` da lista na URL pública
- Afiliados (Amazon/Mercado Livre) estão fora do escopo do MVP mas a arquitetura deve permitir adicionar um campo `external_links` no disco futuramente sem migration complexa
