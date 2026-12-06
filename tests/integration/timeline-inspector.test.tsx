import React, { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ExecutionTimeline } from '@/components/trace/ExecutionTimeline';
import { ToolCallInspector } from '@/components/trace/ToolCallInspector';
import { TraceImporter } from '@/components/trace/TraceImporter';
import type { NormalizedEvent, NormalizedTrace } from '@/lib/trace/types';

afterEach(() => {
  cleanup();
});

function TestForensicsWorkspace() {
  const [trace, setTrace] = useState<NormalizedTrace | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<NormalizedEvent | null>(null);

  const handleImportSuccess = (nextTrace: NormalizedTrace) => {
    setTrace(nextTrace);
    setSelectedEvent(null);
  };

  return (
    <div>
      <TraceImporter
        onImportSuccess={handleImportSuccess}
        hasActiveTrace={trace !== null}
      />
      {trace ? (
        <div data-testid="active-trace-panel">
          <h2 data-testid="active-trace-title">
            {trace.metadata.title ?? trace.id}
          </h2>
          <ExecutionTimeline
            events={trace.events}
            selectedEventId={selectedEvent?.id ?? null}
            onSelectEvent={setSelectedEvent}
          />
          <ToolCallInspector
            event={selectedEvent}
            events={trace.events}
            onSelectEvent={setSelectedEvent}
          />
        </div>
      ) : null}
    </div>
  );
}

describe('TraceImporter + ExecutionTimeline + ToolCallInspector integration', () => {
  it('loads a sample trace, filters timeline events, and inspects selected events via click and keyboard', () => {
    render(<TestForensicsWorkspace />);

    // 1. Load the "infinite-tool-loop" sample trace
    const loadButton = screen.getByRole('button', {
      name: /Load infinite-tool-loop/i,
    });
    fireEvent.click(loadButton);

    expect(screen.getByTestId('active-trace-panel')).toBeInTheDocument();
    expect(screen.getByText('15 / 15 events')).toBeInTheDocument();

    // Empty inspector state before selection
    expect(screen.getByText('No event selected')).toBeInTheDocument();

    // 2. Filter by status: error
    const statusSelect = screen.getByLabelText('Filter by status');
    fireEvent.change(statusSelect, { target: { value: 'error' } });
    expect(screen.getByText('2 / 15 events')).toBeInTheDocument();
    expect(screen.getByText('max_steps_exceeded')).toBeInTheDocument();

    // Reset status filter, filter by event type: tool_call
    fireEvent.change(statusSelect, { target: { value: 'all' } });
    const typeSelect = screen.getByLabelText('Filter by event type');
    fireEvent.change(typeSelect, { target: { value: 'tool_call' } });
    expect(screen.getByText('4 / 15 events')).toBeInTheDocument();

    // Search filter with no match -> Clear filters CTA
    const searchInput = screen.getByLabelText('Search timeline events');
    fireEvent.change(searchInput, { target: { value: 'nonexistent_tool_xyz' } });
    expect(screen.getByText('No matching events')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Clear filters/i }));
    expect(screen.getByText('15 / 15 events')).toBeInTheDocument();

    // 3. Click an event to inspect it
    const listbox = screen.getByRole('listbox', {
      name: 'Execution timeline events',
    });
    const options = within(listbox).getAllByRole('option');
    expect(options).toHaveLength(15);

    // Click evt-3 (search_database tool_call)
    fireEvent.click(options[3]);
    expect(screen.getByText('id: evt-3')).toBeInTheDocument();
    expect(screen.getAllByText('95 ms').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/"table": "churn_metrics"/)).toBeInTheDocument();

    // Jump to parent event (evt-2) from ToolCallInspector
    const parentJumpButton = screen.getByRole('button', {
      name: /#2 gpt-4o \(evt-2\)/i,
    });
    fireEvent.click(parentJumpButton);
    expect(screen.getByText('id: evt-2')).toBeInTheDocument();

    // 4. Keyboard navigation: ArrowDown from options[0] -> options[1], then Enter selects evt-1
    options[0].focus();
    fireEvent.keyDown(options[0], { key: 'ArrowDown' });
    expect(document.activeElement).toBe(options[1]);
    fireEvent.keyDown(options[1], { key: 'Enter' });
    expect(screen.getByText('id: evt-1')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'plan_initial_query' })
    ).toBeInTheDocument();

    // ArrowUp moves back to options[0] and Space selects evt-0
    fireEvent.keyDown(options[1], { key: 'ArrowUp' });
    expect(document.activeElement).toBe(options[0]);
    fireEvent.keyDown(options[0], { key: ' ' });
    expect(screen.getByText('id: evt-0')).toBeInTheDocument();
  });

  it('shows an inline error on invalid paste import without clearing the active valid trace', () => {
    render(<TestForensicsWorkspace />);

    // Load a valid sample trace first
    fireEvent.click(
      screen.getByRole('button', { name: /Load healthy-multi-agent/i })
    );
    expect(screen.getByText('8 / 8 events')).toBeInTheDocument();

    // Select first event
    const listbox = screen.getByRole('listbox', {
      name: 'Execution timeline events',
    });
    const firstOption = within(listbox).getAllByRole('option')[0];
    fireEvent.click(firstOption);
    expect(screen.getByText('id: hma-0')).toBeInTheDocument();

    // Attempt invalid paste import
    const textarea = screen.getByLabelText(/Paste JSON or JSONL trace payload/i);
    fireEvent.change(textarea, { target: { value: '{ invalid json !!!' } });
    fireEvent.click(screen.getByRole('button', { name: /Import Trace/i }));

    // Error banner appears and mentions preservation of active trace
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/Import failed/i);
    expect(alert).toHaveTextContent(/Your current active trace was preserved/i);

    // Active valid trace and selected event remain intact
    expect(screen.getByText('8 / 8 events')).toBeInTheDocument();
    expect(screen.getByText('id: hma-0')).toBeInTheDocument();
  });

  it('displays "Not recorded" for missing timestamp, duration, and parent without fabricating values', () => {
    render(<TestForensicsWorkspace />);

    const textarea = screen.getByLabelText(/Paste JSON or JSONL trace payload/i);
    const minimalTrace = JSON.stringify({
      events: [
        {
          id: 'bare-evt',
          type: 'tool_call',
          name: 'minimal_tool',
          status: 'unknown',
        },
      ],
    });
    fireEvent.change(textarea, { target: { value: minimalTrace } });
    fireEvent.click(screen.getByRole('button', { name: /Import Trace/i }));

    const listbox = screen.getByRole('listbox', {
      name: 'Execution timeline events',
    });
    fireEvent.click(within(listbox).getByRole('option'));

    expect(screen.getByText('id: bare-evt')).toBeInTheDocument();
    // Timestamp, Duration, and Parent Event should all report "Not recorded"
    expect(screen.getAllByText('Not recorded')).toHaveLength(3);
    expect(screen.getByText('No input recorded')).toBeInTheDocument();
    expect(screen.getByText('No output recorded')).toBeInTheDocument();
  });
});
