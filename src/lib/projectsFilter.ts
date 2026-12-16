import type { ProjectCategory, ProjectItem } from '@/data/portfolio';

export type ProjectFilterOption = 'Todos' | ProjectCategory;

export const CATEGORY_FILTERS: readonly ProjectFilterOption[] = [
  'Todos',
  'Web',
  'Software',
  'Mobile & PC',
];

export function filterProjects(
  projects: readonly ProjectItem[],
  filter: ProjectFilterOption,
): ProjectItem[] {
  if (filter === 'Todos') return [...projects];
  return projects.filter((project) => project.category === filter);
}

export function countProjectsByCategory(
  projects: readonly ProjectItem[],
): Record<ProjectFilterOption, number> {
  const counts: Record<ProjectFilterOption, number> = {
    Todos: projects.length,
    Web: 0,
    Software: 0,
    'Mobile & PC': 0,
  };

  for (const project of projects) {
    counts[project.category] += 1;
  }

  return counts;
}

export function findProjectBySlug(
  projects: readonly ProjectItem[],
  slug: string,
): ProjectItem | null {
  return projects.find((project) => project.slug === slug) ?? null;
}
