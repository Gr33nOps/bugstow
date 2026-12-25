import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import 'fake-indexeddb/auto'
import { closeDB, DB_NAME, getDB } from '../storage/db'
import { IndexedDbIssueRepository, IndexedDbScreenshotRepository } from '../repositories/indexedDbRepositories'
import { createBackupData, decryptBackup, encryptBackup, restoreBackupData, validateBackupStructure } from '../services/backupService'
import { migrateBackupToTeam } from '../services/teamMigration'
import { syncIssueScreenshots, ScreenshotSyncError } from '../services/teamApi'
import type { BackupData } from '../types'

const png = (text: string) => new Blob([text], { type: 'image/png' })
const issues = new IndexedDbIssueRepository()
const screenshots = new IndexedDbScreenshotRepository()

beforeEach(async () => {
  await closeDB()
  await new Promise(resolve => {
    const request = indexedDB.deleteDatabase(DB_NAME)
    request.onsuccess = request.onerror = request.onblocked = resolve
  })
})
afterEach(async () => {
  vi.unstubAllGlobals()
  await closeDB()
})

describe('Local screenshots survive edits', () => {
  async function issueWithThree() {
    const created = await issues.create({ title: 'Three', description: '', projectId: null, type: 'bug' }, png('1'), '1.png')
    return issues.updateWithScreenshots(created.id, {}, {
      keepScreenshotIds: created.screenshotIds || [],
      newScreenshots: [{ blob: png('2'), filename: '2.png' }, { blob: png('3'), filename: '3.png' }],
    })
  }

  it('keeps every screenshot when only the status changes', async () => {
    const issue = await issueWithThree()
    expect(issue.screenshotIds).toHaveLength(3)
    const updated = await issues.updateWithScreenshot(issue.id, { status: 'blocked' })
    expect(updated.screenshotIds).toEqual(issue.screenshotIds)
    expect(updated.screenshotId).toBe(issue.screenshotIds![0])
    expect(await screenshots.getAll()).toHaveLength(3)
  })

  it('replaces or removes only the first one', async () => {
    const issue = await issueWithThree()
    const [, second, third] = issue.screenshotIds!
    const replaced = await issues.updateWithScreenshot(issue.id, {}, png('new'), 'new.png')
    expect(replaced.screenshotIds!.slice(1)).toEqual([second, third])
    const removed = await issues.updateWithScreenshot(issue.id, {}, null)
    expect(removed.screenshotIds).toEqual([second, third])
    expect(removed.screenshotId).toBe(second)
    expect(await screenshots.getAll()).toHaveLength(2)
  })
})

it('keeps fix references on a new issue, and updates more than 200 issues at once', async () => {
  const link = 'https://github.com/acme/web/pull/3'
  const created = await issues.create({ title: 'x', description: '', projectId: null, type: 'bug', fixReferences: [link] })
  expect((await issues.getById(created.id))?.fixReferences).toEqual([link])
  const ids = [created.id]
  for (let i = 0; i < 205; i++) ids.push((await issues.create({ title: `n${i}`, description: '', projectId: null, type: 'bug' })).id)
  await issues.bulkUpdate(ids, { status: 'fixed' })
  expect((await issues.getAll()).every(issue => issue.status === 'fixed')).toBe(true)
})

it('opens the database again after a failed attempt', async () => {
  const open = vi.spyOn(indexedDB, 'open').mockImplementationOnce(() => { throw new Error('blocked') })
  await expect(getDB()).rejects.toThrow('blocked')
  open.mockRestore()
  expect((await getDB()).name).toBe(DB_NAME)
})

describe('backup files', () => {
  const at = '2026-01-01T00:00:00.000Z'
  const backup = (over: Partial<Record<'projects' | 'issues' | 'screenshots', unknown[]>> = {}) =>
    ({ version: 1, createdAt: at, appVersion: 'x', projects: [], issues: [], screenshots: [], ...over })

  it('refuses entries that are not records, without throwing', () => {
    for (const bad of [
      backup({ issues: [null] }),
      backup({ projects: ['x'] }),
      backup({ issues: [{ id: 5, title: 'x', type: 'bug', status: 'open' }] }),
      backup({ screenshots: [{ id: 's', dataUrl: 'https://example.com/a.png' }] }),
    ]) expect(validateBackupStructure(bad).isValid).toBe(false)
  })

  it('repairs fields that would break the app', async () => {
    await restoreBackupData(backup({
      projects: [{ id: 'p', name: 'P', color: 'url(x)' }],
      issues: [{ id: 'i', title: 'T', type: 'weird', status: 'open', projectId: 'gone', createdAt: 'nope' }],
      screenshots: [{ id: 's', dataUrl: 'data:text/html;base64,PGI+', createdAt: at }],
    }) as unknown as BackupData)
    const db = await getDB()
    expect(await db.get('projects', 'p')).toMatchObject({ color: '#5B50F6' })
    const issue = (await db.get('issues', 'i'))!
    expect(issue).toMatchObject({ type: 'bug', projectId: null, description: '' })
    expect(Number.isNaN(Date.parse(issue.createdAt))).toBe(false)
    expect((await db.get('screenshots', 's'))!.mimeType).toBe('image/png')
  })

  it('ignores spaces around the passphrase and honours the iterations in the file', async () => {
    const payload = await encryptBackup(await createBackupData(), 'secret words ')
    expect((await decryptBackup(payload, ' secret words')).issues).toEqual([])
    await expect(decryptBackup({ ...payload, iterations: 1000 }, 'secret words')).rejects.toThrow()
    expect(validateBackupStructure({ ...payload, iterations: 1e12 }).isValid).toBe(false)
  })
})

describe('screenshots that fail part-way', () => {
  const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

  it('says which ones arrived', async () => {
    let n = 0
    vi.stubGlobal('fetch', async () => (++n === 1 ? answer(201, { id: 'new-1' }) : answer(413, { error: 'Too large' })))
    const error = await syncIssueScreenshots('i', ['old'], ['old'], [
      { base64: 'A', mimeType: 'image/png' }, { base64: 'B', mimeType: 'image/png' },
    ]).catch(e => e)
    expect(error).toBeInstanceOf(ScreenshotSyncError)
    expect(error).toMatchObject({ message: 'Too large', ids: ['old', 'new-1'], uploadedIds: ['new-1'] })
  })

  it('copying Local to Team carries on past a refused image, but stops when the server is gone', async () => {
    const at = '2026-01-01T00:00:00.000Z'
    const issue = (id: string, shot: string) => ({ id, title: id, description: '', type: 'bug', status: 'open', projectId: null, screenshotId: shot, screenshotIds: [shot], createdAt: at, updatedAt: at })
    const data = {
      projects: [], issues: [issue('a', 's1'), issue('b', 's2')],
      screenshots: ['s1', 's2'].map(id => ({ id, mimeType: 'image/png', createdAt: at, dataUrl: 'data:image/png;base64,AAAA' })),
    } as unknown as BackupData
    let status = 413
    let uploads = 0
    vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
      if (url.includes('/projects')) return answer(200, { projects: [] })
      if (url.includes('/issues')) return answer(201, { issue: { id: String(init.body).length + 'x' } })
      return ++uploads === 1 ? answer(status, { error: 'no' }) : answer(201, { id: 'ok' })
    })
    expect(await migrateBackupToTeam(data, 't')).toMatchObject({ issues: 2, screenshots: 1, failedScreenshots: 1 })
    status = 401
    uploads = 0
    await expect(migrateBackupToTeam(data, 't')).rejects.toThrow()
  })
})
