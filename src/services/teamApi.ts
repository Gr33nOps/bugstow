import type { IssueType, IssuePriority, IssueSeverity, IssueDetails, IssueStatus } from '../types'
import type { ExportSummary } from '../../server/src/githubExport'

export function exportGithubIssues(teamId: string, repo: string, token: string, issueIds: string[]): Promise<ExportSummary> {
  return api('github-export', { method: 'POST', body: JSON.stringify({ teamId, repo, token, issueIds }) })
}
import type { Team, TeamMember, TeamInvite, TeamProject, TeamIssue, TeamIssueEvent, CurrentUser } from '../types/team'

/** An API error with the HTTP status and, when present, the server's error code and body. */
export class TeamApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    readonly body?: Record<string, unknown>
  ) {
    super(message)
  }
}

/** Thrown when an issue was saved by someone else since it was loaded (HTTP 409). */
export class IssueConflictError extends TeamApiError {
  constructor(message: string, readonly latest: TeamIssue) {
    super(message, 409, 'CONFLICT')
  }
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api/${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  })
  if (!res.ok) {
    let msg = `Request failed (${res.status}).`
    let body: Record<string, unknown> | undefined
    try {
      body = await res.json()
      if (typeof body?.error === 'string') msg = body.error
    } catch {
      // ignore parse errors
    }
    if (res.status === 409 && body?.code === 'CONFLICT' && body.issue) {
      throw new IssueConflictError(msg, body.issue as TeamIssue)
    }
    throw new TeamApiError(msg, res.status, typeof body?.code === 'string' ? body.code : undefined, body)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

// ── Current user & server admin ─────────────────────────────────────────────
export async function getMe(): Promise<CurrentUser> {
  return api<CurrentUser>('me')
}
/** Server admin only. Returns a one-time temporary password for the user. */
export async function resetUserPassword(userId: string): Promise<string> {
  return (
    await api<{ temporaryPassword: string }>('admin/users/reset-password', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    })
  ).temporaryPassword
}

// ── Teams ──────────────────────────────────────────────────────────────────
export async function listTeams(): Promise<Team[]> {
  return (await api<{ teams: Team[] }>('teams')).teams
}
export async function createTeam(name: string): Promise<Team> {
  return (await api<{ team: Team }>('teams', { method: 'POST', body: JSON.stringify({ name }) })).team
}

// ── Members ─────────────────────────────────────────────────────────────────
export async function listMembers(teamId: string): Promise<{ members: TeamMember[]; invites: TeamInvite[] }> {
  return api(`members?teamId=${encodeURIComponent(teamId)}`)
}
export async function inviteMember(teamId: string, email: string, role: 'admin' | 'member'): Promise<void> {
  await api(`members?teamId=${encodeURIComponent(teamId)}`, {
    method: 'POST',
    body: JSON.stringify({ email, role }),
  })
}
export async function removeMember(teamId: string, userId: string): Promise<void> {
  await api(`members?teamId=${encodeURIComponent(teamId)}&userId=${encodeURIComponent(userId)}`, {
    method: 'DELETE',
  })
}
export async function cancelInvite(teamId: string, inviteId: string): Promise<void> {
  await api(`members?teamId=${encodeURIComponent(teamId)}&inviteId=${encodeURIComponent(inviteId)}`, {
    method: 'DELETE',
  })
}

// ── Projects ────────────────────────────────────────────────────────────────
export async function listProjects(teamId: string): Promise<TeamProject[]> {
  return (await api<{ projects: TeamProject[] }>(`projects?teamId=${encodeURIComponent(teamId)}`)).projects
}
export async function createProject(
  teamId: string,
  name: string,
  color: string,
  description?: string
): Promise<TeamProject> {
  return (
    await api<{ project: TeamProject }>(`projects?teamId=${encodeURIComponent(teamId)}`, {
      method: 'POST',
      body: JSON.stringify({ name, color, description }),
    })
  ).project
}
export async function deleteProject(id: string): Promise<void> {
  await api(`projects?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
}

/** Moves a project, with its issues, to another workspace you are in. */
export async function moveProject(projectId: string, toTeamId: string): Promise<{ moved: number }> {
  return api('projects/move', { method: 'POST', body: JSON.stringify({ projectId, toTeamId }) })
}

// ── Issues ──────────────────────────────────────────────────────────────────
export async function listIssues(teamId: string): Promise<TeamIssue[]> {
  return (await api<{ issues: TeamIssue[] }>(`issues?teamId=${encodeURIComponent(teamId)}`)).issues
}
export async function createIssue(
  teamId: string,
  data: { title: string; description: string; type: IssueType; customType?: string; projectId: string | null; assigneeId: string | null; priority?: IssuePriority; severity?: IssueSeverity | null; details?: IssueDetails }
): Promise<TeamIssue> {
  return (
    await api<{ issue: TeamIssue }>(`issues?teamId=${encodeURIComponent(teamId)}`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  ).issue
}
/**
 * Copy an issue in from Local, keeping whether it's completed and its GitHub
 * link. `existing` is true when that GitHub issue is already in the team; it
 * is then left as it is and not copied a second time.
 */
export async function copyIssueIn(
  teamId: string,
  data: {
    title: string
    description: string
    type: IssueType
    customType?: string
    status: IssueStatus
    priority?: IssuePriority
    severity?: IssueSeverity | null
    details?: IssueDetails
    projectId: string | null
    githubUrl?: string
    githubNumber?: number
    fixReferences?: string[]
  }
): Promise<{ issue: TeamIssue; existing?: boolean }> {
  return api(`issues?teamId=${encodeURIComponent(teamId)}`, { method: 'POST', body: JSON.stringify(data) })
}
/**
 * Save changes to an issue. `expectedUpdatedAt` is the version you edited;
 * if a teammate saved in between, this throws IssueConflictError instead of
 * overwriting their change.
 */
export async function updateIssue(
  id: string,
  updates: Partial<{
    title: string
    description: string
    type: IssueType
    customType: string | null
    status: IssueStatus
    priority: IssuePriority
    severity: IssueSeverity | null
    details: IssueDetails
    projectId: string | null
    assigneeId: string | null
    fixReferences: string[]
  }>,
  expectedUpdatedAt?: string
): Promise<TeamIssue> {
  return (
    await api<{ issue: TeamIssue }>(`issues?id=${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ ...updates, expectedUpdatedAt }),
    })
  ).issue
}
export async function deleteIssue(id: string): Promise<void> {
  await api(`issues?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
}
export async function listTrash(teamId: string): Promise<TeamIssue[]> {
  return (await api<{ issues: TeamIssue[] }>(`issues/trash?teamId=${encodeURIComponent(teamId)}`)).issues
}
export async function getLinkedIssue(id: string): Promise<TeamIssue> {
  return (await api<{ issue: TeamIssue }>(`issues/link?id=${encodeURIComponent(id)}`)).issue
}
export async function restoreIssue(id: string): Promise<TeamIssue> {
  return (await api<{ issue: TeamIssue }>(`issues/restore?id=${encodeURIComponent(id)}`, { method: 'POST' })).issue
}
export async function purgeIssue(id: string): Promise<void> {
  await api(`issues/purge?id=${encodeURIComponent(id)}`, { method: 'DELETE', body: JSON.stringify({ confirm: true }) })
}
export async function listIssueActivity(id: string): Promise<TeamIssueEvent[]> {
  return (await api<{ events: TeamIssueEvent[] }>(`issues/activity?id=${encodeURIComponent(id)}`)).events
}
export async function addIssueComment(id: string, body: string): Promise<TeamIssueEvent> {
  return (await api<{ comment: TeamIssueEvent }>(`issues/comments?id=${encodeURIComponent(id)}`, { method: 'POST', body: JSON.stringify({ body }) })).comment
}
export async function deleteIssueComment(id: string, commentId: string): Promise<void> {
  await api(`issues/comments?id=${encodeURIComponent(id)}&commentId=${encodeURIComponent(commentId)}`, { method: 'DELETE' })
}
export async function bulkUpdateIssues(teamId: string, ids: string[], changes: Record<string, unknown>): Promise<number> {
  return (await api<{ updated: number }>('issues/bulk', { method: 'POST', body: JSON.stringify({ teamId, ids, changes }) })).updated
}

// ── Screenshots ─────────────────────────────────────────────────────────────
export async function uploadScreenshot(
  issueId: string,
  base64: string,
  mimeType: string,
  filename?: string
): Promise<string> {
  return (
    await api<{ id: string }>(`screenshots?issueId=${encodeURIComponent(issueId)}`, {
      method: 'POST',
      body: JSON.stringify({ base64, mimeType, filename }),
    })
  ).id
}
export async function deleteScreenshot(id: string): Promise<void> {
  await api(`screenshots?id=${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export interface ScreenshotUpload {
  base64: string
  mimeType: string
  filename?: string
}

/** Some screenshots couldn't be saved. `ids` is what the issue has now; `uploadedIds` were added. */
export class ScreenshotSyncError extends Error {
  constructor(message: string, readonly ids: string[], readonly uploadedIds: string[]) {
    super(message)
  }
}

/** Apply an edit to an issue's screenshot collection and return its final IDs. */
export async function syncIssueScreenshots(
  issueId: string,
  currentIds: string[],
  keepIds: string[],
  additions: ScreenshotUpload[],
): Promise<string[]> {
  const keep = new Set(keepIds)
  const uploaded: string[] = []
  const deleted = new Set<string>()
  try {
    for (const screenshot of additions) {
      uploaded.push(
        await uploadScreenshot(
          issueId,
          screenshot.base64,
          screenshot.mimeType,
          screenshot.filename,
        ),
      )
    }
    // Upload first so a network failure never removes the user's existing images.
    for (const id of currentIds) {
      if (keep.has(id)) continue
      await deleteScreenshot(id)
      deleted.add(id)
    }
  } catch (err) {
    // Say how far it got, so trying again doesn't upload the same images twice.
    throw new ScreenshotSyncError(
      err instanceof Error ? err.message : 'Could not update screenshots.',
      [...currentIds.filter(id => !deleted.has(id)), ...uploaded],
      uploaded,
    )
  }
  return [...currentIds.filter((id) => keep.has(id)), ...uploaded]
}
export async function fetchScreenshotBlob(id: string): Promise<Blob> {
  const res = await fetch(`/api/screenshots?id=${encodeURIComponent(id)}`, {
    credentials: 'include',
  })
  if (!res.ok) throw new Error('Could not load screenshot.')
  return res.blob()
}

// ── GitHub import ────────────────────────────────────────────────────────────
export async function importGithubIssues(params: {
  teamId: string
  projectId: string | null
  /** Create a project with this name for the new issues (when projectId is null). */
  newProjectName?: string
  repo: string
  token: string
  includeClosed: boolean
}): Promise<{ imported: number; updated: number; unchanged: number; projectId: string | null }> {
  return api('github-import', { method: 'POST', body: JSON.stringify(params) })
}

// ── Backups (server administrator) ───────────────────────────────────────────
export interface BackupStatus {
  backups: string[]
  automatic: boolean
  intervalHours: number
  retention: number
  external: {
    configured: boolean
    dir: string | null
    lastSuccessAt: string | null
    lastBackup: string | null
    lastError: string | null
    lastErrorAt: string | null
    backups: string[]
  }
}
export async function listBackups(): Promise<BackupStatus> {
  return api<BackupStatus>('admin/backups')
}
export async function runBackupNow(): Promise<{
  ok: true
  external: Omit<BackupStatus['external'], 'backups'>
}> {
  return api('admin/backup', { method: 'POST' })
}

// ── Invite links (no email) ──────────────────────────────────────────────────
export interface InviteLink {
  id: string
  role: 'admin' | 'member'
  created_at: string
}
export async function listInviteLinks(teamId: string): Promise<InviteLink[]> {
  return (await api<{ links: InviteLink[] }>(`invite-links?teamId=${encodeURIComponent(teamId)}`)).links
}
/** The token is returned only here, once; the server keeps just its hash. */
export async function createInviteLink(teamId: string, role: 'admin' | 'member'): Promise<{ token: string; link: InviteLink }> {
  return api(`invite-links?teamId=${encodeURIComponent(teamId)}`, { method: 'POST', body: JSON.stringify({ role }) })
}
export async function deleteInviteLink(teamId: string, id: string): Promise<void> {
  await api(`invite-links?teamId=${encodeURIComponent(teamId)}&id=${encodeURIComponent(id)}`, { method: 'DELETE' })
}
