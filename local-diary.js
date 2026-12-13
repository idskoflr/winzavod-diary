export function readLocalDiary(storage) {
  try {
    const visits = JSON.parse((storage ?? localStorage).getItem('winzavod-diary') ?? '[]')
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
