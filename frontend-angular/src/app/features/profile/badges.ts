import { Profile } from '../../core/models/taskflow.models';

export interface Badge {
  id: string;
  label: string;
  description: string;
  earned: boolean;
}

/** Badges are derived from the profile stats alone, so both backends produce the same result. */
export function computeBadges(profile: Profile): Badge[] {
  const { projects, totalTasks, done } = profile.stats;
  return [
    {
      id: 'first-project',
      label: 'Project starter',
      description: 'Create your first project',
      earned: projects >= 1,
    },
    {
      id: 'first-task',
      label: 'Task creator',
      description: 'Add your first task',
      earned: totalTasks >= 1,
    },
    {
      id: 'finisher',
      label: 'Finisher',
      description: 'Complete 5 tasks',
      earned: done >= 5,
    },
    {
      id: 'organizer',
      label: 'Organizer',
      description: 'Run 3 projects',
      earned: projects >= 3,
    },
    {
      id: 'power-user',
      label: 'Power user',
      description: 'Complete 25 tasks',
      earned: done >= 25,
    },
    {
      id: 'admin',
      label: 'Admin',
      description: 'Administrator account',
      earned: profile.role === 'ADMIN',
    },
  ];
}
