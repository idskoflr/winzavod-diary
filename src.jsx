import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Alert, Button, Select, TextArea, TextInput, ThemeProvider } from '@gravity-ui/uikit'
import '@gravity-ui/uikit/styles/fonts.css'
import '@gravity-ui/uikit/styles/styles.css'
import './style.css'
import exhibitionCatalog from './exhibitions.json'

import { deleteExhibition, importDiary, readDiary, readLocalDiary, saveExhibition, supabase } from './diary-api'

const galleries = [
  'Галерея Ovcharenko',
  '11.12 GALLERY',
  'Галерея ФАЙНАРТ',
  'Галерея Икс Эль',
  'Галерея Тотибадзе',
  'Галерея pop/off/art',
  'Галерея БИС АРТ',
  'Галерея a—с—т—р—a',
  'Галерея PENNLAB',
  'Галерея Школы дизайна НИУ ВШЭ',
  'БУДУЩЕЕ/FUTURO',
  'ПиранезиLAB',
  'Галерея АРТЗИП',
]
const otherGallery = 'other'
const galleryOptions = [
  ...galleries.map(gallery => ({value: gallery, content: gallery})),
  {value: otherGallery, content: 'Другое'},
]
const fields = [
  { name: 'title', label: 'Название выставки', required: true },
  { name: 'gallery', label: 'Галерея', required: true },
  { name: 'curators', label: 'Кураторы (если известны)' },
  { name: 'concept', label: 'По какому принципу экспонаты объединены в пространстве?', multiline: true },
  { name: 'work', label: 'Какая работа привлекла ваше внимание?', multiline: true },
  { name: 'association', label: 'Придумайте одну ассоциацию с посещенной выставкой.', multiline: true },
]
const dateFormat = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' })
const exhibitionPlural = new Intl.PluralRules('ru-RU')
const exhibitionLabels = { one: 'выставка', few: 'выставки', many: 'выставок', other: 'выставки' }
const formFields = [fields[1], fields[0], ...fields.slice(2)]

function ExhibitionTitle({ initialValue, gallery, date }) {
  const [title, setTitle] = useState(initialValue ?? '')
  const [selected, setSelected] = useState(false)
  const query = title.trim().toLocaleLowerCase('ru')
  const matchesVisit = item => item.startsOn <= date && date <= item.endsOn
  const suggestions = selected ? [] : exhibitionCatalog
    .filter(item => item.gallery === gallery && (
      query ? item.title.toLocaleLowerCase('ru').includes(query) : matchesVisit(item)
    ))
    .sort((first, second) => Number(matchesVisit(second)) - Number(matchesVisit(first))
      || second.startsOn.localeCompare(first.startsOn))
    .slice(0, 6)

  return (
    <div className="form-field">
      <label>
        <span>Название выставки <span className="required-mark" aria-hidden="true">*</span></span>
        <TextInput name="title" value={title} controlProps={{ required: true, autoComplete: 'off' }}
          onUpdate={value => { setTitle(value); setSelected(false) }} />
      </label>
      {suggestions.length > 0 && (
        <ul className="exhibition-suggestions" aria-label="Подсказки из архива Винзавода">
          {suggestions.map(item => (
            <li key={item.source}>
              <Button type="button" view="outlined" width="max" onClick={() => {
                setTitle(item.title)
                setSelected(true)
              }}>
                <span className="list-content">
                  <strong>{item.title}</strong>
                  <span>{dateFormat.formatRange(new Date(item.startsOn), new Date(item.endsOn))}</span>
                </span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function EmailAccess() {
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(() => {
    const query = new URLSearchParams(window.location.search)
    const hash = new URLSearchParams(window.location.hash.slice(1))
    return query.has('error') || hash.has('error')
      ? 'Ссылка недействительна или устарела. Запросите новую.'
      : ''
  })

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const address = email.trim()
      const { error } = await supabase.auth.signInWithOtp({
        email: address,
        options: { emailRedirectTo: new URL(window.location.pathname, window.location.origin).href },
      })
      if (error) throw error
      setSentTo(address)
    } catch (failure) {
      setError(failure.status === 429
        ? 'Слишком много запросов. Подождите и попробуйте снова.'
        : 'Не удалось отправить ссылку. Проверьте адрес и попробуйте снова.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section>
      <h1>{sentTo ? 'Проверьте почту' : 'Вход в дневник'}</h1>
      <form onSubmit={submit}>
        {sentTo ? (
          <p role="status">Мы отправили ссылку на {sentTo}. Откройте письмо и перейдите по ссылке, чтобы войти в дневник.</p>
        ) : (
          <label>
            <span>Электронная почта</span>
            <TextInput type="email" value={email} onUpdate={setEmail} disabled={busy}
              controlProps={{ required: true, autoComplete: 'email' }} />
          </label>
        )}
        {error && <div role="alert"><Alert theme="danger" message={error} /></div>}
        <div className="actions">
          <Button type="submit" view="action" disabled={busy}>{sentTo ? 'Отправить ссылку снова' : 'Получить ссылку'}</Button>
          {sentTo && <Button type="button" view="outlined" disabled={busy} onClick={() => {
            setError('')
            setSentTo('')
          }}>Изменить адрес</Button>}
        </div>
      </form>
    </section>
  )
}

function Diary({ session }) {
  const [visits, setVisits] = useState([])
  const [loadState, setLoadState] = useState('loading')
  const [busy, setBusy] = useState(false)
  const [legacy] = useState(readLocalDiary)
  const importKey = `winzavod-diary-imported:${session.user.id}`
  const [imported, setImported] = useState(() => {
    try {
      return localStorage.getItem(importKey) === '1'
    } catch {
      return false
    }
  })
  const [page, setPage] = useState({ screen: 'diary' })
  const [date, setDate] = useState('')
  const [draft, setDraft] = useState({})
  const [gallery, setGallery] = useState('')
  const [error, setError] = useState('')
  const pendingSave = useRef(null)
  const visit = visits.find(item => item.id === page.visitId)
  const entry = visit?.entries.find(item => item.id === page.entryId)

  useEffect(() => {
    let active = true
    readDiary(session).then(data => {
      if (active) {
        setVisits(data)
        setLoadState('ready')
      }
    }).catch(() => {
      if (active) setLoadState('error')
    })
    return () => { active = false }
  }, [])

  async function refresh() {
    setLoadState('loading')
    try {
      setVisits(await readDiary(session))
      setLoadState('ready')
    } catch {
      setLoadState('error')
    }
  }

  async function run(action, message) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await action()
    } catch {
      setError(message)
    } finally {
      setBusy(false)
    }
  }

  function navigate(screen, visitId, entryId) {
    setError('')
    setPage({ screen, visitId, entryId })
    window.scrollTo(0, 0)
  }

  function signOut() {
    run(async () => {
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) throw error
    }, 'Не удалось выйти. Попробуйте снова.')
  }

  function saveEntry(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values = Object.fromEntries(fields.map(({ name }) => [name, (form.get(name) ?? '').trim()]))
    values.gallery = gallery === otherGallery ? (form.get('customGallery') ?? '').trim() : gallery
    if (!(visit?.date ?? date) || !values.title || !values.gallery) {
      setError('Укажите дату посещения, название выставки и галерею.')
      return
    }

    const signature = JSON.stringify([visit?.id, visit?.date ?? date, values])
    if (pendingSave.current?.signature !== signature) {
      pendingSave.current = { signature, visitId: visit?.id ?? crypto.randomUUID(), entryId: crypto.randomUUID() }
    }
    const { visitId, entryId } = pendingSave.current
    run(async () => {
      await saveExhibition(session, visitId, visit ? null : date, { id: entryId, ...values })
      pendingSave.current = null
      setDraft({})
      setGallery('')
      navigate('visit', visitId)
      await refresh()
    }, 'Не удалось подтвердить сохранение. Проверьте соединение и попробуйте снова.')
  }

  function deleteEntry() {
    if (busy || !window.confirm(`Удалить запись «${entry.title}»? Если она последняя, посещение тоже будет удалено.`)) return
    run(async () => {
      const removedVisit = await deleteExhibition(session, visit.id, entry.id)
      if (removedVisit) navigate('diary')
      else navigate('visit', visit.id)
      await refresh()
    }, 'Не удалось подтвердить удаление. Обновите дневник, чтобы проверить результат.')
  }

  const existingEntries = new Set(visits.flatMap(item => item.entries.map(record => record.id)))
  const hasLocalEntries = legacy?.some(item => item.entries.some(record => !existingEntries.has(record.id)))

  function transferDiary() {
    if (busy || !window.confirm(`Перенести записи из этого браузера в дневник ${session.user.email}?`)) return
    run(async () => {
      await importDiary(session, legacy)
      setImported(true)
      try {
        localStorage.setItem(importKey, '1')
      } catch {
        // The server already saved the records.
      }
      await refresh()
    }, 'Перенос прервался. Можно повторить его без дубликатов. Локальные записи сохранены.')
  }

  if (loadState === 'loading') return <section><p role="status">Загружаем дневник…</p></section>
  if (loadState === 'error') return (
    <section>
      <div role="alert"><Alert theme="danger" message="Не удалось загрузить дневник." /></div>
      <div className="actions">
        <Button view="action" onClick={refresh}>Повторить загрузку</Button>
        <Button view="outlined" disabled={busy} onClick={signOut}>Выйти</Button>
      </div>
      {error && <div role="alert"><Alert theme="danger" message={error} /></div>}
    </section>
  )

  const screen = page.visitId && !visit ? 'diary' : page.entryId && !entry ? 'visit' : page.screen
  return (
    <>
      {screen === 'diary' && (
        <section>
          <h1>Дневник</h1>
          <div className="diary-session">
            <span>{session.user.email}</span>
            <Button view="outlined" disabled={busy} onClick={signOut}>Выйти</Button>
          </div>
          {error && <div role="alert"><Alert theme="danger" message={error} /></div>}
          {legacy === null && <p>Не удалось прочитать старые записи в этом браузере.</p>}
          {!imported && hasLocalEntries && (
            <Button view="outlined" disabled={busy} onClick={transferDiary}>Перенести записи из этого браузера</Button>
          )}
          {visits.length === 0 && <p>Добавьте первое посещение, чтобы сохранить впечатления о выставках.</p>}
          <Button view="action" disabled={busy} onClick={() => { pendingSave.current = null; setDate(''); navigate('visit') }}>Новое посещение</Button>
          {visits.length > 0 && (
            <ul className="diary-visits">
              {[...visits].reverse().map(({ id, date, entries: [first, ...rest] }) => (
                <li key={id}>
                  <Button view="flat" width="max" size="l" className="diary-visit" disabled={busy} onClick={() => navigate('visit', id)}>
                    <span className="list-content exhibition-label">
                      <strong>{first.title}</strong>
                      <span>{first.gallery} · <time dateTime={date}>{dateFormat.format(new Date(date))}</time></span>
                      {rest.length > 0 && <span>Ещё {rest.length} {exhibitionLabels[exhibitionPlural.select(rest.length)]}</span>}
                    </span>
                    <span className="diary-visit-arrow" aria-hidden="true">→</span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {screen === 'visit' && (
        <section>
          <Button view="outlined" onClick={() => { setDraft({}); setGallery(''); navigate('diary') }}>← К дневнику</Button>
          <h1>{visit ? 'Посещения' : 'Новое посещение'}</h1>
          {visit ? (
            <>
              <p><time dateTime={visit.date}>{dateFormat.format(new Date(visit.date))}</time></p>
              <Button view="action" onClick={() => navigate('entry', visit.id)}>Добавить выставку</Button>
              <ul>
                {visit.entries.map(item => (
                  <li key={item.id}>
                    <Button view="outlined" width="max" size="l" className="list-button" onClick={() => navigate('entry', visit.id, item.id)}>
                      <span className="list-content exhibition-label"><strong>{item.title}</strong>
                      <span>{item.gallery}</span></span>
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <form onSubmit={event => {
              event.preventDefault()
              setDate(new FormData(event.currentTarget).get('date'))
              navigate('entry')
            }}>
              <label><span>Дата посещения <span className="required-mark" aria-hidden="true">*</span></span><input type="date" name="date" required value={date} onChange={event => setDate(event.target.value)} /></label>
              <Button view="action" type="submit">Добавить выставку</Button>
            </form>
          )}
        </section>
      )}
      {screen === 'entry' && (
        <section>
          <h1>{entry ? entry.title : 'Новая запись'}</h1>
          {entry ? (
            <>
              <p><time dateTime={visit.date}>{dateFormat.format(new Date(visit.date))}</time></p>
              <dl>
                {fields.slice(1).filter(({ name }) => entry[name]).map(({ name, label }) => (
                  <React.Fragment key={name}>
                    <dt>{label}</dt>
                    <dd>{entry[name]}</dd>
                  </React.Fragment>
                ))}
              </dl>
              {error && <div role="alert"><Alert theme="danger" message={error} /></div>}
              <div className="actions">
                <Button view="outlined" disabled={busy} onClick={() => navigate('visit', visit.id)}>← К посещениям</Button>
                <Button view="outlined-danger" disabled={busy} onClick={deleteEntry}>Удалить запись</Button>
              </div>
            </>
          ) : (
            <form onSubmit={saveEntry}>
              <Button type="button" view="outlined" disabled={busy} onClick={event => {
                setDraft(Object.fromEntries(new FormData(event.currentTarget.form)))
                navigate('visit', visit?.id)
              }}>← К посещениям</Button>
              {formFields.map(({ name, label, required, multiline }) => name === 'gallery' ? (
                <React.Fragment key={name}>
                  <div className="form-field">
                    <span id="gallery-label">Галерея <span className="required-mark" aria-hidden="true">*</span></span>
                    <Select
                      aria-labelledby="gallery-label"
                      aria-required="true"
                      placeholder="Выберите галерею"
                      options={galleryOptions}
                      value={gallery ? [gallery] : []}
                      onUpdate={values => setGallery(values[0] ?? '')}
                      width="max"
                    />
                  </div>
                  {gallery === otherGallery && (
                    <label>
                      <span>Название площадки <span className="required-mark" aria-hidden="true">*</span></span>
                      <TextInput name="customGallery" controlProps={{ required: true }} defaultValue={draft.customGallery} placeholder="Например, Цех Красного" />
                    </label>
                  )}
                </React.Fragment>
              ) : name === 'title' ? (
                <ExhibitionTitle key={name} initialValue={draft.title} gallery={gallery} date={visit?.date ?? date} />
              ) : (
                <label key={name}>
                  <span>{label}{required && <span className="required-mark" aria-hidden="true"> *</span>}</span>
                  {multiline ? <TextArea name={name} rows={3} defaultValue={draft[name]} /> : <TextInput name={name} controlProps={{ required }} defaultValue={draft[name]} />}
                </label>
              ))}
              {error && <div role="alert"><Alert theme="danger" message={error} /></div>}
              <div className="actions">
                <Button view="action" type="submit" disabled={busy}>Сохранить</Button>
                <Button type="button" view="outlined" disabled={busy} onClick={() => {
                  pendingSave.current = null
                  setDraft({})
                  setGallery('')
                  navigate('visit', visit?.id)
                }}>Отмена</Button>
              </div>
            </form>
          )}
        </section>
      )}
    </>
  )
}

function App() {
  const [session, setSession] = useState(undefined)
  useEffect(() => {
    if (!supabase) return
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })
    return () => subscription.unsubscribe()
  }, [])

  return (
    <main>
      <header className="diary-header">
        <img src={`${import.meta.env.BASE_URL}winzavod-logo.svg`} alt="Центр современного искусства Винзавод" width="111" height="125" />
        <span>Выставочный дневник Винзавода</span>
      </header>
      {!supabase ? <section><Alert theme="danger" message="Добавьте URL и клиентский ключ Supabase в .env.local." /></section>
        : session === undefined ? <section><p role="status">Проверяем сеанс…</p></section>
          : session ? <Diary key={session.user.id} session={session} /> : <EmailAccess />}
    </main>
  )
}

createRoot(document.getElementById('root')).render(<ThemeProvider theme="light"><App /></ThemeProvider>)
