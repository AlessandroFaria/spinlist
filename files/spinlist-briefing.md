# Spinlist — Briefing MVP

## Visão geral

Spinlist é um PWA para colecionadores de vinil cadastrarem e compartilharem suas coleções com amigos. O usuário cadastra discos via câmera (leitura de código de barras), os dados são buscados automaticamente na Discogs API, e as listas podem ser compartilhadas via link público ou privado.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React + Vite + TypeScript |
| Estilo | Tailwind CSS |
| Banco de dados | Supabase (PostgreSQL) |
| Autenticação | Supabase Auth |
| Hospedagem | Hostinger (deploy via FTP da pasta `dist`) |
| Barcode | ZXing (`@zxing/library`) |
| API de discos | Discogs API (REST, sem OAuth) |
| PWA | Vite PWA plugin (`vite-plugin-pwa`) |

---

## PWA

O app deve ser instalável no iPhone via Safari ("Adicionar à Tela de Início") e funcionar como app nativo em tela cheia.

Configurar obrigatoriamente:
- `manifest.json` com nome "Spinlist", ícones em 192x192 e 512x512, `display: standalone`, `theme_color` e `background_color`
- Service worker via `vite-plugin-pwa` com estratégia `NetworkFirst` para as chamadas de API e `CacheFirst` para assets estáticos
- HTTPS obrigatório (Hostinger fornece SSL gratuito — sem isso a câmera não funciona no iOS)

---

## Autenticação

Usar Supabase Auth com:
- Email + senha
- Login com Google (OAuth)
- Recuperação de senha por email

Após login/cadastro, redirecionar para `/meu-perfil` se for o primeiro acesso (para configurar nome e username), senão para `/colecao`.

---

## Modelo de dados (Supabase)

### `profiles`
```sql
id uuid references auth.users primary key
username text unique not null
display_name text not null
created_at timestamp default now()
```

### `records` (discos)
```sql
id uuid primary key default gen_random_uuid()
user_id uuid references profiles(id)
discogs_id text
artist text not null
album text not null
year integer
label text
cover_url text
notes text
rating numeric(2,1) check (rating >= 0.5 and rating <= 5.0)
created_at timestamp default now()
```

### `lists`
```sql
id uuid primary key default gen_random_uuid()
user_id uuid references profiles(id)
name text not null
is_public boolean default true
share_token text unique default gen_random_uuid()
created_at timestamp default now()
```

### `list_records`
```sql
list_id uuid references lists(id)
record_id uuid references records(id)
added_at timestamp default now()
primary key (list_id, record_id)
```

---

## Fluxos principais

### 1. Cadastro de disco

1. Usuário toca em "Adicionar disco"
2. App abre câmera via `getUserMedia`
3. ZXing lê o código de barras (EAN-13 ou UPC-A)
4. App busca o código na Discogs API:
   - `GET https://api.discogs.com/database/search?barcode={code}&type=release`
5. Se encontrar: preenche automaticamente artista, álbum, ano, gravadora e `cover_url` (campo `thumb` ou `cover_image` da resposta)
6. Se não encontrar: abre formulário manual com os campos em branco
7. Usuário pode adicionar notas e dar uma nota (0.5 a 5 estrelas, meia estrela)
8. Usuário escolhe em qual lista adicionar o disco (ou cria uma nova)
9. Salva no Supabase

**Fallback se câmera não estiver disponível:** botão "Buscar manualmente" que abre um campo de texto para buscar por artista ou álbum na Discogs API.

### 2. Compartilhamento de lista

- Cada lista tem um `share_token` gerado automaticamente
- URL pública: `spinlist.com.br/lista/{share_token}`
- O usuário escolhe se a lista é pública (qualquer um com o link vê) ou privada (só o dono vê)
- Visitante sem conta pode visualizar mas não interagir

### 3. Perfil público

- URL: `spinlist.com.br/{username}`
- Exibe nome, listas públicas do usuário e total de discos
- Visitante sem conta pode visualizar

---

## Telas

### `/` — Landing / Login
- Se não autenticado: tela de login com email/senha e botão "Entrar com Google"
- Link para cadastro
- Se autenticado: redireciona para `/colecao`

### `/cadastro` — Cadastro de conta
- Nome de exibição
- Username (validar unicidade em tempo real)
- Email
- Senha

### `/colecao` — Coleção pessoal (home logada)
- Lista de discos do usuário com capa, artista, álbum e nota
- Filtro por lista
- Botão flutuante "+" para adicionar disco
- Menu lateral ou bottom nav com: Coleção, Listas, Perfil

### `/adicionar` — Adicionar disco
- Botão "Escanear código de barras" (abre câmera)
- Botão "Buscar manualmente"
- Após busca: formulário de confirmação com campos preenchidos
- Campo de notas (opcional)
- Campo de nota/rating (estrelas, opcional)
- Seletor de lista

### `/listas` — Gerenciar listas
- Listas do usuário com nome, número de discos e status (pública/privada)
- Botão para criar nova lista
- Ao tocar numa lista: abre a lista com os discos

### `/lista/{share_token}` — Lista compartilhada (pública)
- Visível sem login
- Nome da lista, dono, discos com capa, artista, álbum e nota
- Banner sutil: "Crie sua lista no Spinlist →"

### `/{username}` — Perfil público
- Nome e username
- Total de discos
- Listas públicas
- Visível sem login

### `/perfil` — Perfil próprio
- Editar nome e username
- Ver listas
- Botão de logout

---

## Integração Discogs API

- Base URL: `https://api.discogs.com`
- Autenticação: `User-Agent` obrigatório no header — usar `Spinlist/1.0 +https://spinlist.com.br`
- Sem necessidade de OAuth para buscas públicas
- Endpoints usados:
  - Busca por barcode: `GET /database/search?barcode={code}&type=release`
  - Busca manual: `GET /database/search?q={query}&type=release`
- Rate limit: 60 req/min — suficiente para MVP
- Campo de capa: usar `cover_image` (preferencial) ou `thumb` da resposta

---

## Leitor de código de barras (ZXing)

```bash
npm install @zxing/library
```

- Usar `BrowserMultiFormatReader` para suportar EAN-13 e UPC-A
- Exibir preview da câmera em um `<video>` element
- Ao detectar o código, pausar a câmera e acionar a busca na Discogs
- Tratar permissão negada com mensagem clara e fallback para busca manual

---

## Sistema de rating

- Escala: 0.5 a 5.0 com incremento de 0.5 (meia estrela)
- Componente de estrelas interativo com suporte a meia estrela
- Campo opcional — disco sem nota exibe estrelas vazias/cinza
- Armazenado como `numeric(2,1)` no Supabase

---

## Identidade visual

**Referência:** Letterboxd — dark, editorial, focado no conteúdo.

- Tema escuro como padrão
- Tipografia: `Inter` para UI, display em peso bold para títulos de álbuns
- Cor de destaque: verde-limão (`#C8F53C`) ou âmbar (`#F5A623`) — escolher uma e manter consistente
- Capas dos discos como elemento visual dominante nas listas
- Sem gradientes decorativos, sem sombras pesadas
- Bottom navigation no mobile com 3 itens: Coleção, Listas, Perfil

---

## Configuração do ambiente

### `.env`
```
VITE_SUPABASE_URL=sua_url_supabase
VITE_SUPABASE_ANON_KEY=sua_chave_anon
VITE_DISCOGS_USER_AGENT=Spinlist/1.0 +https://spinlist.com.br
```

### Deploy na Hostinger
1. `npm run build` gera a pasta `dist`
2. Upload da pasta `dist` via FTP para `public_html`
3. Configurar redirect para `index.html` no `.htaccess`:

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

## Fora do escopo do MVP

- Afiliados Amazon / Mercado Livre (próxima fase)
- Recomendações automáticas por coleção
- Feed ou descoberta pública
- Condição do disco (M / NM / VG+)
- App nativo (iOS/Android)
- Notificações push

---

## Próximos passos após MVP

1. Afiliados: botão "Ver na Amazon" e "Ver no Mercado Livre" na tela do disco com links de afiliado
2. Recomendações: seção "Você pode gostar" baseada nos gêneros e artistas da coleção
3. Condição do disco para uso futuro em marketplace entre colecionadores
