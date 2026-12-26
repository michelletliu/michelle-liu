/**
 * Matches a folder of photos to events by the date they were taken and adds
 * them to each event's Event Photos entry in Sanity. macOS only (uses sips).
 *
 * From the repo root:
 *   npm run event-photos -- ~/Desktop/event-photos            Preview the matches
 *   npm run event-photos -- ~/Desktop/event-photos --upload   Upload and publish
 *
 * For photos with no date, or days with two events, put them in a subfolder
 * named after the event's Luma slug (luma.com/<slug>).
 *
 * Safe to run again: photos already on an event are skipped. If you delete one
 * in the Studio, take it out of the folder too or the next run adds it back.
 */
import {execFile} from 'node:child_process'
import {mkdtemp, readdir, readFile, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import path from 'node:path'
import {promisify} from 'node:util'
import {getCliClient} from 'sanity/cli'
import exifReader from 'exif-reader'
import sharp from 'sharp'
import {matchPhotos, type Event, type Photo} from './matchEventPhotos'

const run = promisify(execFile)
const IMAGE = /\.(jpe?g|png|heic|heif|webp|tiff?)$/i
const MAX_SIZE = 2400
const EVENTS_FILE = path.join(process.cwd(), '../src/components/events/events.json')

/** sharp can't decode iPhone HEICs, so macOS converts those first. */
async function readImage(file: string, tempDir: string): Promise<Buffer> {
  if (!/\.hei[cf]$/i.test(file)) return readFile(file)
  const converted = path.join(tempDir, 'converted.jpg')
  await run('sips', ['-s', 'format', 'jpeg', file, '--out', converted])
  return readFile(converted)
}

async function dateTaken(image: Buffer): Promise<string | undefined> {
  const {exif} = await sharp(image).metadata()
  // Camera-local time, which exif-reader labels as UTC
  const taken = exif && exifReader(exif).Photo?.DateTimeOriginal
  return taken?.toISOString().slice(0, 19).replace('T', ' ')
}

async function readPhotos(folder: string, tempDir: string): Promise<Photo[]> {
  const files = (await readdir(folder, {recursive: true})).filter(
    (file) => IMAGE.test(file) && !path.basename(file).startsWith('.'),
  )
  const photos: Photo[] = []
  for (const relative of files) {
    const file = path.join(folder, relative)
    photos.push({
      file,
      folder: relative.includes(path.sep) ? relative.split(path.sep)[0] : undefined,
      taken: await dateTaken(await readImage(file, tempDir)),
    })
  }
  return photos.sort((a, b) => (a.taken ?? '').localeCompare(b.taken ?? ''))
}

/** Web-sized JPEG. sharp drops all metadata, so no GPS location goes public. */
async function prepare(file: string, tempDir: string): Promise<Buffer> {
  return sharp(await readImage(file, tempDir))
    .rotate()
    .resize(MAX_SIZE, MAX_SIZE, {fit: 'inside', withoutEnlargement: true})
    .jpeg({quality: 88})
    .toBuffer()
}

async function upload(event: Event, photos: Photo[], tempDir: string) {
  const client = getCliClient({apiVersion: '2026-01-06'}).withConfig({perspective: 'raw'})
  const assetIds: string[] = []
  for (const {file} of photos) {
    const asset = await client.assets.upload('image', await prepare(file, tempDir), {
      filename: `${path.parse(file).name}.jpg`,
    })
    assetIds.push(asset._id)
  }

  const lumaUrl = `https://luma.com/${event.slug}`
  const query = '*[_type == "eventPhotos" && lumaUrl == $lumaUrl]{_id, photos}'
  let entries = await client.fetch(query, {lumaUrl})
  if (entries.length === 0) {
    const _id = `eventPhotos-${event.slug}`
    await client.createIfNotExists({_id, _type: 'eventPhotos', title: event.title, lumaUrl})
    entries = [{_id}]
  }

  // An entry being edited in the Studio also has a draft; keep both in step
  let added = 0
  for (const {_id, photos: existing} of entries) {
    const present = new Set(existing?.map((photo: any) => photo.asset?._ref))
    const missing = [...new Set(assetIds)].filter((id) => !present.has(id))
    added = Math.max(added, missing.length)
    if (missing.length === 0) continue
    await client
      .patch(_id)
      .setIfMissing({photos: []})
      .append(
        'photos',
        missing.map((_ref) => ({_type: 'image', asset: {_type: 'reference', _ref}})),
      )
      .commit({autoGenerateArrayKeys: true})
  }
  console.log(`✓ ${event.title}: ${added} added, ${photos.length - added} already there`)
}

async function main() {
  const args = process.argv.slice(2)
  const folderArg = args.find((arg) => !arg.startsWith('--') && !arg.endsWith('.ts'))
  if (!folderArg) throw new Error('Usage: npm run event-photos -- <folder> [--upload]')
  // npm runs this from the Studio folder, so resolve from where it was typed
  const folder = path.resolve(process.env.INIT_CWD ?? '.', folderArg)

  const tempDir = await mkdtemp(path.join(tmpdir(), 'event-photos-'))
  try {
    const events: Event[] = JSON.parse(await readFile(EVENTS_FILE, 'utf8'))
    const {matched, unmatched} = matchPhotos(await readPhotos(folder, tempDir), events)

    for (const [event, photos] of matched) {
      console.log(`\n${event.title} (${event.date}): ${photos.length}`)
      for (const {file} of photos) console.log(`  ${path.relative(folder, file)}`)
    }
    if (unmatched.length) console.log(`\nNot matched: ${unmatched.length}`)
    for (const {photo, reason} of unmatched) {
      console.log(`  ${path.relative(folder, photo.file)}: ${reason}`)
    }

    if (!args.includes('--upload')) {
      console.log('\nPreview only. Add --upload to publish the matched photos.')
      return
    }
    console.log('')
    for (const [event, photos] of matched) await upload(event, photos, tempDir)
  } finally {
    await rm(tempDir, {recursive: true})
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exit(1)
})
