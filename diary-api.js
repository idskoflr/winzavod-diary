import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabase = url && key ? createClient(url, key) : null

function dataClient(session) {
  return createClient(url, key, { accessToken: async () => session.access_token })
}

async function result(query) {
  const { data, error } = await query
  if (error) throw error
  return data
}

async function readPages(query) {
  const rows = []
  const size = 100
  for (let offset = 0; ; offset += size) {
    const page = await result(query().range(offset, offset + size - 1))
    rows.push(...page)
    if (page.length < size) return rows
  }
}

export async function readDiary(session) {
  const client = dataClient(session)
  const [visits, entries] = await Promise.all([
    readPages(() => client.from('visits').select('id,date').order('created_at').order('id')),
    readPages(() => client.from('exhibition_entries')
      .select('id,visit_id,title,gallery,curators,concept,work,association')
      .order('visit_id').order('position')),
  ])
  const byVisit = new Map(visits.map(visit => [visit.id, { ...visit, entries: [] }]))
  for (const { visit_id, ...entry } of entries) byVisit.get(visit_id)?.entries.push(entry)
  return [...byVisit.values()].filter(visit => visit.entries.length)
}

function save(client, visitId, date, entry) {
  return result(client.rpc('save_exhibition_entry', {
    p_visit_id: visitId,
    p_entry_id: entry.id,
    p_visit_date: date,
    p_title: entry.title,
    p_gallery: entry.gallery,
    p_curators: entry.curators ?? '',
    p_concept: entry.concept ?? '',
    p_work: entry.work ?? '',
    p_association: entry.association ?? '',
  }))
}

export function saveExhibition(session, visitId, date, entry) {
  return save(dataClient(session), visitId, date, entry)
}

export function deleteExhibition(session, visitId, entryId) {
  return result(dataClient(session).rpc('delete_exhibition_entry', {
    p_visit_id: visitId, p_entry_id: entryId,
  }))
}

export function readLocalDiary() {
  try {
    const visits = JSON.parse(localStorage.getItem('winzavod-diary') ?? '[]')
    const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
    const validEntry = entry => entry && uuid.test(entry.id)
      && ['title', 'gallery'].every(name => typeof entry[name] === 'string' && entry[name].trim())
      && ['curators', 'concept', 'work', 'association'].every(name =>
        entry[name] == null || typeof entry[name] === 'string')
    const validVisit = visit => visit && uuid.test(visit.id)
      && /^\d{4}-\d{2}-\d{2}$/.test(visit.date)
      && Array.isArray(visit.entries) && visit.entries.every(validEntry)
    if (!Array.isArray(visits) || !visits.every(validVisit)) return null
    return visits.filter(visit => visit.entries.length)
  } catch {
    return null
  }
}

export async function importDiary(session, visits) {
  const client = dataClient(session)
  for (const visit of visits) {
    for (const entry of visit.entries) {
      await save(client, visit.id, visit.date, entry)
    }
  }
}
