import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TimelineList } from '../../frontend/src/components/TimelineList';

describe('TimelineList', () => {
  it('renders timeline milestone entries', () => {
    render(
      <TimelineList
        entries={[
          { id: 1, title: 'Port Departure', subtitle: 'Hamburg Port', timestamp: '2026-12-01' },
        ]}
      />
    );
    expect(screen.getByText('Port Departure')).toBeInTheDocument();
    expect(screen.getByText('Hamburg Port')).toBeInTheDocument();
  });
});
