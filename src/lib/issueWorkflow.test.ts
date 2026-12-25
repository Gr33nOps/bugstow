import { describe, expect, it } from 'vitest'
import { filterAndSortIssues, normalizeIssueFields } from './issueWorkflow'

const issues = [
  { id: 'a', title: 'Login fails', description: '', status: 'in_progress', priority: 'high', severity: 'major', projectId: 'web', type: 'bug', createdAt: '2025-01-01', updatedAt: '2025-01-04' },
  { id: 'b', title: 'Button overlap', description: '', status: 'blocked', priority: 'critical', severity: 'minor', projectId: 'web', type: 'uiux', createdAt: '2025-01-02', updatedAt: '2025-01-03' },
  { id: 'c', title: 'Login typo', description: '', status: 'fixed', priority: 'low', severity: null, projectId: null, type: 'bug', createdAt: '2025-01-03', updatedAt: '2025-01-02' },
]

describe('issue workflow', () => {
  it('defaults legacy priority and preserves an existing fixed status', () => {
    expect(normalizeIssueFields({ status: 'fixed' })).toMatchObject({ priority: 'medium', status: 'fixed' })
  })
  it('keeps active work and blocked issues in the not completed view', () => {
    expect(filterAndSortIssues(issues, { status: 'active', sort: 'created', direction: 'desc' }).map(i => i.id)).toEqual(['b', 'a'])
  })
  it('filters severity, type, project, and text then sorts priority in both directions', () => {
    expect(filterAndSortIssues(issues, { severity: 'major', type: 'bug', project: 'web', query: 'login', sort: 'priority', direction: 'asc' }).map(i => i.id)).toEqual(['a'])
    expect(filterAndSortIssues(issues, { project: 'web', sort: 'priority', direction: 'desc' }).map(i => i.id)).toEqual(['b', 'a'])
    expect(filterAndSortIssues(issues, { project: 'web', sort: 'priority', direction: 'asc' }).map(i => i.id)).toEqual(['a', 'b'])
  })
  it('filters by inclusive creation and update dates', () => {
    expect(filterAndSortIssues(issues, { createdFrom: '2025-01-02', createdTo: '2025-01-03', updatedFrom: '2025-01-03' }).map(i => i.id)).toEqual(['b'])
  })
})

describe('dates and names as people see them', () => {
  it('filters by the local calendar day, not the UTC one', () => {
    // Half an hour past local midnight, whatever the time zone.
    const early = new Date(2025, 5, 10, 0, 30).toISOString()
    const late = new Date(2025, 5, 10, 23, 30).toISOString()
    const both = [{ ...issues[0], id: 'early', createdAt: early }, { ...issues[0], id: 'late', createdAt: late }]
    expect(filterAndSortIssues(both, { createdFrom: '2025-06-10', createdTo: '2025-06-10' })).toHaveLength(2)
    expect(filterAndSortIssues(both, { createdFrom: '2025-06-11' })).toHaveLength(0)
    expect(filterAndSortIssues(both, { createdTo: '2025-06-09' })).toHaveLength(0)
  })
  it('sorts projects by name, not by id', () => {
    const list = [{ ...issues[0], id: '1', projectId: 'aaa' }, { ...issues[0], id: '2', projectId: 'zzz' }]
    const projectNames = { aaa: 'Website', zzz: 'api' }
    expect(filterAndSortIssues(list, { sort: 'project', direction: 'asc', projectNames }).map(i => i.id)).toEqual(['2', '1'])
  })
})
