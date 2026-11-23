import React, { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Alert, Button, Select, TextArea, TextInput, ThemeProvider } from '@gravity-ui/uikit'
import '@gravity-ui/uikit/styles/fonts.css'
import '@gravity-ui/uikit/styles/styles.css'
import './style.css'
import exhibitionCatalog from './exhibitions.json'

const storageKey = 'winzavod-diary'
const demoRegistrationKey = 'winzavod-demo-registered'
const demoSessionKey = 'winzavod-demo-session'
const demoEmail = 'visitor@example.com'
const demoCode = '123456'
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

function DemoAccess({ registered, onSuccess }) {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [showCode, setShowCode] = useState(false)
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState('')

  function requestCode(event) {
    event.preventDefault()
    if (email.trim().toLowerCase() !== demoEmail) {
      setError(`Введи тестовый адрес ${demoEmail}.`)
      return
    }
    setError('')
    setShowCode(true)
  }

  async function verifyCode(event) {
    event.preventDefault()
    setError('')
    setChecking(true)
    await new Promise(resolve => window.setTimeout(resolve, 350))
    setChecking(false)
    if (code.trim() !== demoCode) {
      setError(`Код не подходит. Попробуй ${demoCode}.`)
      return
    }
    try {
      onSuccess()
    } catch {
      setError('Не удалось сохранить демо-вход в браузере.')
    }
  }

  return (
    <section>
      <h1>{showCode ? 'Введите код' : registered ? 'Вход' : 'Регистрация'}</h1>
      <p>Демо-вход. Письмо не отправляется.</p>
      {showCode ? (
        <form key="code" onSubmit={verifyCode}>
          <p>Демонстрационный код — <strong>{demoCode}</strong>.</p>
          <label>
            <span>Код</span>
            <TextInput value={code} onUpdate={setCode} disabled={checking}
              controlProps={{ required: true, inputMode: 'numeric', autoComplete: 'off' }} />
          </label>
          {error && <div role="alert"><Alert theme="danger" message={error} /></div>}
          <div className="actions">
            <Button type="submit" view="action" disabled={checking}>
              {checking ? 'Проверяем код…' : registered ? 'Войти' : 'Зарегистрироваться'}
            </Button>
            <Button type="button" view="outlined" disabled={checking} onClick={() => {
              setCode('')
              setError('')
              setShowCode(false)
            }}>Изменить адрес</Button>
          </div>
        </form>
      ) : (
        <form key="email" onSubmit={requestCode}>
          <label>
            <span>Электронная почта</span>
            <TextInput type="email" value={email} onUpdate={setEmail}
              controlProps={{ required: true, autoComplete: 'off' }} />
          </label>
          <p>Тестовый адрес — <strong>{demoEmail}</strong>.</p>
          {error && <div role="alert"><Alert theme="danger" message={error} /></div>}
          <Button type="submit" view="action">Получить код</Button>
        </form>
      )}
    </section>
  )
}

function App() {
  const [registered, setRegistered] = useState(() => localStorage.getItem(demoRegistrationKey) === '1')
  const [signedIn, setSignedIn] = useState(() => sessionStorage.getItem(demoSessionKey) === '1')
  const [visits, setVisits] = useState(() => {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]')
    return saved.filter(item => item.entries.length > 0)
  })
  const [page, setPage] = useState({ screen: 'diary' })
  const [date, setDate] = useState('')
  const [draft, setDraft] = useState({})
  const [gallery, setGallery] = useState('')
  const [error, setError] = useState('')
  const visit = visits.find(item => item.id === page.visitId)
  const entry = visit?.entries.find(item => item.id === page.entryId)

  function signIn() {
    localStorage.setItem(demoRegistrationKey, '1')
    sessionStorage.setItem(demoSessionKey, '1')
    setRegistered(true)
    setSignedIn(true)
  }

  function signOut() {
    sessionStorage.removeItem(demoSessionKey)
    setSignedIn(false)
  }

  function navigate(screen, visitId, entryId) {
    setError('')
    setPage({ screen, visitId, entryId })
    window.scrollTo(0, 0)
  }

  function persist(next) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      setError('Не удалось сохранить данные в браузере.')
      return false
    }
    setVisits(next)
    return true
  }

  function saveEntry(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const values = Object.fromEntries(fields.map(({ name }) => [name, (form.get(name) ?? '').trim()]))
    values.gallery = gallery === otherGallery ? (form.get('customGallery') ?? '').trim() : gallery
    if (!values.title || !values.gallery) {
      setError('Введите название выставки и галерею.')
      return
    }
    const currentVisit = visit ?? { id: crypto.randomUUID(), date, entries: [] }
    const updated = {
      ...currentVisit,
      entries: [...currentVisit.entries, { id: crypto.randomUUID(), ...values }],
    }
    const next = visit ? visits.map(item => item.id === updated.id ? updated : item) : [...visits, updated]
    if (persist(next)) {
      setDraft({})
      setGallery('')
      navigate('visit', updated.id)
    }
  }

  function deleteEntry() {
    const lastEntry = visit.entries.length === 1
    const message = lastEntry
      ? `Удалить запись «${entry.title}» и это посещение?`
      : `Удалить запись «${entry.title}»?`
    if (!window.confirm(message)) return

    if (lastEntry) {
      if (persist(visits.filter(item => item.id !== visit.id))) navigate('diary')
      return
    }

    const updated = { ...visit, entries: visit.entries.filter(item => item.id !== entry.id) }
    const next = visits.map(item => item.id === updated.id ? updated : item)
    if (persist(next)) navigate('visit', updated.id)
  }

  return (
    <main>
      <header className="diary-header">
        <img src="/winzavod-logo.svg" alt="Центр современного искусства Винзавод" width="111" height="125" />
        <span>Выставочный дневник Винзавода</span>
      </header>
      {!signedIn && <DemoAccess registered={registered} onSuccess={signIn} />}
      {signedIn && page.screen === 'diary' && (
        <section>
          <h1>Дневник</h1>
          <div className="diary-session">
            <span>Демо-вход</span>
            <Button view="outlined" onClick={signOut}>Выйти</Button>
          </div>
          {visits.length === 0 && <p>Добавьте первое посещение, чтобы сохранить впечатления о выставках.</p>}
          <Button view="action" onClick={() => { setDate(''); navigate('visit') }}>Новое посещение</Button>
          {visits.length > 0 && (
            <ul className="diary-visits">
              {[...visits].reverse().map(({ id, date, entries: [first, ...rest] }) => (
                <li key={id}>
                  <Button view="flat" width="max" size="l" className="diary-visit" onClick={() => navigate('visit', id)}>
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
      {signedIn && page.screen === 'visit' && (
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
            <form onSubmit={event => { event.preventDefault(); navigate('entry') }}>
              <label><span>Дата посещения <span className="required-mark" aria-hidden="true">*</span></span><input type="date" required value={date} onChange={event => setDate(event.target.value)} /></label>
              <Button view="action" type="submit">Добавить выставку</Button>
            </form>
          )}
        </section>
      )}
      {signedIn && page.screen === 'entry' && (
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
                <Button view="outlined" onClick={() => navigate('visit', visit.id)}>← К посещениям</Button>
                <Button view="outlined-danger" onClick={deleteEntry}>Удалить запись</Button>
              </div>
            </>
          ) : (
            <form onSubmit={saveEntry}>
              <Button type="button" view="outlined" onClick={event => {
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
                <Button view="action" type="submit">Сохранить</Button>
                <Button type="button" view="outlined" onClick={() => { setDraft({}); setGallery(''); navigate('visit', visit?.id) }}>Отмена</Button>
              </div>
            </form>
          )}
        </section>
      )}
    </main>
  )
}

createRoot(document.getElementById('root')).render(<ThemeProvider theme="light"><App /></ThemeProvider>)
