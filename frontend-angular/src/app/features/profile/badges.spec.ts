import { Profile } from '../../core/models/taskflow.models';
import { computeBadges } from './badges';

function profile(stats: Partial<Profile['stats']>, role: Profile['role'] = 'USER'): Profile {
  return {
    id: 1,
    name: 'Ada',
    email: 'ada@example.com',
    role,
    stats: { projects: 0, totalTasks: 0, todo: 0, inProgress: 0, done: 0, ...stats },
  };
}

const earned = (p: Profile) =>
  computeBadges(p)
    .filter((b) => b.earned)
    .map((b) => b.id);

describe('computeBadges', () => {
  it('awards nothing to an empty account', () => {
    expect(earned(profile({}))).toEqual([]);
  });

  it('awards the starter badges for the first project and task', () => {
    expect(earned(profile({ projects: 1, totalTasks: 1, todo: 1 }))).toEqual([
      'first-project',
      'first-task',
    ]);
  });

  it('awards finisher at exactly 5 done tasks, not 4', () => {
    expect(earned(profile({ projects: 1, totalTasks: 4, done: 4 }))).not.toContain('finisher');
    expect(earned(profile({ projects: 1, totalTasks: 5, done: 5 }))).toContain('finisher');
  });

  it('awards the admin badge by role', () => {
    expect(earned(profile({}, 'ADMIN'))).toEqual(['admin']);
  });
});
