export interface Profile {
  id: string
  username: string
  display_name: string
  created_at: string
}

export interface Record {
  id: string
  user_id: string
  discogs_id?: string
  artist: string
  album: string
  year?: number
  label?: string
  cover_url?: string
  notes?: string
  rating?: number
  created_at: string
}

export interface List {
  id: string
  user_id: string
  name: string
  is_public: boolean
  share_token: string
  created_at: string
}

export interface ListRecord {
  list_id: string
  record_id: string
  added_at: string
}

export interface DiscogsResult {
  id: number
  title: string
  year?: number
  label?: string[]
  cover_image?: string
  thumb?: string
  barcode?: string[]
}
