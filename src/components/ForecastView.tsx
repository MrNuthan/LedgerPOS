import React from 'react';
import { AppData } from '../types';
import {
  computeForecast,
  computeInsights,
  formatDate,
  formatINR,
} from '../lib/store';
import { InsightsList, TomorrowPlanSection } from './OverviewView';
import { Card, EmptyState, PageHeader, SectionHeading, StatusLabel } from './ui';

interface ForecastViewProps {
  data: AppData;
}

export const ForecastView: React.FC<ForecastViewProps> = ({ data }) => {
  const forecast = computeForecast(data);

  if (!forecast) {
    return (
      <div>
        <PageHeader
          title="Forecast"
          subtitle="7-day guest demand, prep plates, and ingredient budget"
        />
        <Card>
          <EmptyState
            title="Forecast unlocks after 14 days of history"
            description="Save bills for at least 14 days and tomorrow’s meal prep plan and 7-day projections will appear here automatically."
          />
        </Card>
      </div>
    );
  }

  const insights = computeInsights(data, forecast);

  return (
    <div>
      <PageHeader
        title="Forecast"
        subtitle="Compares matching weekdays in recent weeks, adjusts for trend, and estimates costs from the last 14 days"
        actions={
          <StatusLabel
            tone={
              forecast.conf === 'High'
                ? 'success'
                : forecast.conf === 'Medium'
                  ? 'info'
                  : 'warning'
            }
          >
            {forecast.conf} confidence
          </StatusLabel>
        }
      />

      <TomorrowPlanSection forecast={forecast} />

      <SectionHeading title="Next 7 days" meta="Projected demand & profitability" />
      <Card padding="none" className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-color)] bg-[var(--bg-secondary)]/60 text-[11.5px] text-[var(--text-secondary)]">
                <th className="py-2.5 px-3.5 text-left font-semibold">Day</th>
                <th className="py-2.5 px-3 text-right font-semibold">Guests</th>
                <th className="py-2.5 px-3 text-right font-semibold">Sales</th>
                <th className="py-2.5 px-3 text-right font-semibold">Est. cost</th>
                <th className="py-2.5 px-3.5 text-right font-semibold">Est. profit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {forecast.days.map((d) => (
                <tr
                  key={d.d.toISOString()}
                  className="hover:bg-[var(--bg-secondary)]/55 transition-colors duration-100"
                >
                  <td className="py-2.5 px-3.5 font-medium text-[var(--text-primary)] whitespace-nowrap">
                    {formatDate(d.d)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                    {Math.round(d.g)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                    {formatINR(d.s)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                    {formatINR(d.e)}
                  </td>
                  <td
                    className={`py-2.5 px-3.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                      d.p < 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]'
                    }`}
                  >
                    {formatINR(d.p)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <SectionHeading title="Advice for the owner" />
      <InsightsList items={insights} />
    </div>
  );
};
