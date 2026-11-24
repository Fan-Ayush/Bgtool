import { supabase } from './supabase'

export async function fetchProfile(userId) {
  if (!supabase || !userId) return null
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function updateProfile(userId, patch) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { data, error } = await supabase
    .from('profiles')
    .update(patch)
    .eq('id', userId)
    .select()
    .maybeSingle()
  if (error) throw error
  return data
}

export async function fetchUploads(userId, limit = 200) {
  if (!supabase || !userId) return []
  const { data, error } = await supabase
    .from('uploads')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data ?? []
}

export async function createUpload(row) {
  if (!supabase) return null
  const { data, error } = await supabase
    .from('uploads')
    .insert(row)
    .select()
    .maybeSingle()
  if (error) throw error
  return data
}

export async function deleteUpload(id) {
  if (!supabase) return
  const { error } = await supabase.from('uploads').delete().eq('id', id)
  if (error) throw error
}

export async function clearUploads(userId) {
  if (!supabase) return
  const { error } = await supabase.from('uploads').delete().eq('user_id', userId)
  if (error) throw error
}
