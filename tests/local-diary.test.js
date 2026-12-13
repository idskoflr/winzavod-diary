import assert from 'node:assert/strict'
import { mock, test } from 'node:test'
import { readLocalDiary } from '../local-diary.js'

const date = '2026-11-16'
const entry = { id: '00000000-0000-4000-8000-000000000003', title: 'Выставка', gallery: 'Галерея' }
const visit = { id: '00000000-0000-4000-8000-000000000001', date, entries: [entry] }

function readStored(raw) {
  const getItem = mock.fn(() => raw)
  const result = readLocalDiary({ getItem })
  assert.deepEqual(getItem.mock.calls[0].arguments, ['winzavod-diary'])
  return result
}

test('a browser without a previous diary has nothing to import', () => {
  assert.deepEqual(readStored(null), [])
})

test('legacy entries without optional fields are preserved, and visits on one date stay separate', () => {
  const second = {
    ...visit, id: '00000000-0000-4000-8000-000000000002',
    entries: [{ ...entry, id: '00000000-0000-4000-8000-000000000004' }],
  }
  assert.deepEqual(readStored(JSON.stringify([visit, second])), [visit, second])
})

test('empty legacy visits are excluded', () => {
  assert.deepEqual(readStored(JSON.stringify([{ ...visit, entries: [] }])), [])
})

for (const [label, raw] of [
  ['damaged JSON', '{'],
  ['unknown record shape', '{}'],
  ['a missing required field', JSON.stringify([{ ...visit, entries: [{ ...entry, gallery: ' ' }] }])],
  ['an invalid identifier', JSON.stringify([{ ...visit, id: 'broken' }])],
]) {
  test(`${label} is reported as an unreadable diary`, () => {
    assert.equal(readStored(raw), null)
  })
}
