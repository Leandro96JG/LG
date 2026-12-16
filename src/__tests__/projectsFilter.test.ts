import { describe, expect, it } from 'vitest';
import { PORTFOLIO_DATA } from '@/data/portfolio';
import {
  CATEGORY_FILTERS,
  countProjectsByCategory,
  filterProjects,
  findProjectBySlug,
} from '@/lib/projectsFilter';

describe('projectsFilter', () => {
  it('returns all projects when filter is Todos', () => {
    const result = filterProjects(PORTFOLIO_DATA.projects, 'Todos');
    expect(result).toHaveLength(PORTFOLIO_DATA.projects.length);
  });

  it('filters strictly by each category and counts match', () => {
    const counts = countProjectsByCategory(PORTFOLIO_DATA.projects);
    expect(counts.Todos).toBe(PORTFOLIO_DATA.projects.length);

    for (const cat of CATEGORY_FILTERS) {
      const filtered = filterProjects(PORTFOLIO_DATA.projects, cat);
      expect(filtered).toHaveLength(counts[cat]);
      if (cat !== 'Todos') {
        expect(filtered.every((p) => p.category === cat)).toBe(true);
      }
    }
  });

  it('resolves project by slug and returns null for unknown slug', () => {
    const first = PORTFOLIO_DATA.projects[0]!;
    expect(findProjectBySlug(PORTFOLIO_DATA.projects, first.slug)?.title).toBe(first.title);
    expect(findProjectBySlug(PORTFOLIO_DATA.projects, 'inexistente')).toBeNull();
  });
});
