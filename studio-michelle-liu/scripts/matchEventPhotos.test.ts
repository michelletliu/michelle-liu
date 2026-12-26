import assert from 'node:assert/strict'
import test from 'node:test'
import {eventDay, matchPhotos} from './matchEventPhotos.ts'

const dinner = {slug: 'dinner', title: 'Dinner', date: '2026-10-14'}
const meetup = {slug: 'meetup', title: 'Meetup', date: '2026-11-21'}
const party = {slug: 'party', title: 'Party', date: '2026-11-21'}
const EVENTS = [dinner, meetup, party]

test('eventDay counts the small hours as the night before', () => {
  assert.equal(eventDay('2026-10-14 19:30:00'), '2026-10-14')
  assert.equal(eventDay('2026-11-01 01:15:00'), '2026-10-31')
  assert.equal(eventDay('2026-11-01 05:00:00'), '2026-11-01')
})

test('matchPhotos matches by date taken', () => {
  const photo = {file: 'a.jpg', taken: '2026-10-15 00:40:00'}
  assert.deepEqual([...matchPhotos([photo], EVENTS).matched], [[dinner, [photo]]])
})

test('matchPhotos lets a folder named after an event override the date', () => {
  const photo = {file: 'a.jpg', folder: 'party', taken: '2026-10-14 19:00:00'}
  assert.deepEqual([...matchPhotos([photo], EVENTS).matched], [[party, [photo]]])
})

test('matchPhotos never guesses', () => {
  const {matched, unmatched} = matchPhotos(
    [
      {file: 'two-events.jpg', taken: '2026-11-21 19:00:00'},
      {file: 'no-event.jpg', taken: '2026-01-01 19:00:00'},
      {file: 'no-date.jpg'},
    ],
    EVENTS,
  )
  assert.equal(matched.size, 0)
  assert.deepEqual(
    unmatched.map(({reason}) => reason),
    [
      'two events on 2026-11-21: meetup (Meetup) or party (Party)',
      'no event on 2026-01-01',
      'no date in the photo',
    ],
  )
})
