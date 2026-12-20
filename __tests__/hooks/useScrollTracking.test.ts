// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('useScrollTracking', () => {
  const source = readFileSync(join(process.cwd(), 'hooks', 'useScrollTracking.ts'), 'utf8');

  it('routes engagement events through the consent-aware helper', () => {
    expect(source).toContain("measure('section_view'");
    expect(source).toContain("measure('scroll_depth'");
    expect(source).not.toContain('window as any');
  });
});
