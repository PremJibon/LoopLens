import React from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { LoopLensWorkspace } from '@/components/trace/LoopLensWorkspace';

afterEach(() => {
  cleanup();
});

describe('LoopLensWorkspace end-to-end flow (Phases 1-6)', () => {
  it('loads a sample trace, steps ReplayControls without opening mobile dialog, switches to Metrics tab, and opens ExportDialog', () => {
    render(<LoopLensWorkspace />);

    // Initial empty state
    expect(screen.getByText('AI Agent Run Forensics')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Export Report/i })).not.toBeInTheDocument();

    // 1. Load the "infinite-tool-loop" sample trace
    const loadSampleBtn = screen.getByRole('button', {
      name: /Load infinite-tool-loop/i,
    });
    fireEvent.click(loadSampleBtn);

    // Header actions now include Export Report and Clear
    const exportBtn = screen.getByRole('button', { name: /Export Report/i });
    expect(exportBtn).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Clear/i })).toBeInTheDocument();

    // 2. ReplayControls is rendered in the Timeline tab and starts at Step 1 of 15
    const replayRegion = screen.getByRole('region', {
      name: 'Trace replay controls',
    });
    expect(within(replayRegion).getByText('Step 1 of 15')).toBeInTheDocument();
    expect(screen.getByText('id: evt-0')).toBeInTheDocument();

    // Step forward via Next step button -> updates selectedEventId without opening mobile inspector dialog
    const nextStepBtn = within(replayRegion).getByRole('button', {
      name: 'Next step',
    });
    fireEvent.click(nextStepBtn);

    expect(within(replayRegion).getByText('Step 2 of 15')).toBeInTheDocument();
    expect(screen.getByText('id: evt-1')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // 3. Switch to the Metrics tab and verify MetricsBento renders
    const metricsTab = screen.getByRole('tab', { name: /Metrics/i });
    fireEvent.click(metricsTab);

    const metricsSection = screen.getByRole('region', {
      name: 'Trace metrics summary',
    });
    expect(within(metricsSection).getByText('Total Events')).toBeInTheDocument();
    expect(within(metricsSection).getByText('Event Distribution')).toBeInTheDocument();
    expect(within(metricsSection).getByText('Tool Calls')).toBeInTheDocument();

    // 4. Open ExportDialog from the header Export Report button
    fireEvent.click(exportBtn);

    const exportDialog = screen.getByRole('dialog', {
      name: /Export Diagnostic Report/i,
    });
    expect(exportDialog).toBeInTheDocument();
    expect(
      within(exportDialog).getByRole('tab', { name: /Markdown Report/i }),
    ).toBeInTheDocument();
    expect(
      within(exportDialog).getByRole('tab', { name: /Normalized JSON/i }),
    ).toBeInTheDocument();
    expect(
      within(exportDialog).getByText(/Redact sensitive keys/i),
    ).toBeInTheDocument();
  });
});
