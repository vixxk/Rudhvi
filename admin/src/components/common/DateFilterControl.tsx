import React from 'react';
import {
  DEFAULT_DATE_FILTER,
  DateFilterMode,
  DateFilterState,
  getTodayYmd,
  offsetDaysYmd,
} from '../../utils/dateFilter';

interface DateFilterControlProps {
  value: DateFilterState;
  onChange: (next: DateFilterState) => void;
  allLabel?: string;
  includeUpcoming?: boolean;
  compact?: boolean;
  ariaLabel?: string;
}

const DateFilterControl: React.FC<DateFilterControlProps> = ({
  value,
  onChange,
  allLabel = 'All Dates',
  includeUpcoming = false,
  compact = false,
  ariaLabel = 'Filter by date',
}) => {
  const handleModeChange = (mode: DateFilterMode) => {
    if (mode === 'all') {
      onChange({ ...DEFAULT_DATE_FILTER });
      return;
    }
    if (mode === 'specific') {
      onChange({
        mode: 'specific',
        specificDate: value.specificDate || getTodayYmd(),
        fromDate: value.fromDate,
        toDate: value.toDate,
      });
      return;
    }
    if (mode === 'range') {
      onChange({
        mode: 'range',
        specificDate: value.specificDate,
        fromDate: value.fromDate || offsetDaysYmd(-6),
        toDate: value.toDate || getTodayYmd(),
      });
      return;
    }
    onChange({ ...value, mode });
  };

  const isFiltered = value.mode !== 'all';

  return (
    <div className="admin-date-filter" role="group" aria-label={ariaLabel}>
      <select
        className={`filter-select-input admin-date-filter-select ${isFiltered ? 'is-active' : ''}`}
        value={value.mode}
        onChange={(e) => handleModeChange(e.target.value as DateFilterMode)}
        aria-label={ariaLabel}
        style={compact ? { fontSize: '0.78rem', padding: '0.32rem 0.72rem' } : undefined}
      >
        <option value="all">{allLabel}</option>
        <option value="today">Today</option>
        <option value="yesterday">Yesterday</option>
        <option value="7days">Last 7 Days</option>
        <option value="30days">Last 30 Days</option>
        <option value="this_month">This Month</option>
        {includeUpcoming && <option value="next_7">Next 7 Days</option>}
        {includeUpcoming && <option value="next_30">Next 30 Days</option>}
        <option value="specific">Specific Date</option>
        <option value="range">Custom Range</option>
      </select>

      {value.mode === 'specific' && (
        <div className="admin-date-range-inputs">
          <span className="admin-date-range-label">Date</span>
          <input
            type="date"
            className="admin-date-input"
            value={value.specificDate}
            onChange={(e) =>
              onChange({
                ...value,
                mode: 'specific',
                specificDate: e.target.value,
              })
            }
            aria-label="Specific date"
          />
        </div>
      )}

      {value.mode === 'range' && (
        <div className="admin-date-range-inputs">
          <span className="admin-date-range-label">From</span>
          <input
            type="date"
            className="admin-date-input"
            value={value.fromDate}
            max={value.toDate || undefined}
            onChange={(e) =>
              onChange({
                ...value,
                mode: 'range',
                fromDate: e.target.value,
              })
            }
            aria-label="Start date"
          />
          <span className="admin-date-range-label">To</span>
          <input
            type="date"
            className="admin-date-input"
            value={value.toDate}
            min={value.fromDate || undefined}
            onChange={(e) =>
              onChange({
                ...value,
                mode: 'range',
                toDate: e.target.value,
              })
            }
            aria-label="End date"
          />
        </div>
      )}

      {isFiltered && (
        <button
          type="button"
          className="admin-date-clear-btn"
          title="Clear date filter"
          aria-label="Clear date filter"
          onClick={() => onChange({ ...DEFAULT_DATE_FILTER })}
        >
          ✕
        </button>
      )}
    </div>
  );
};

export default DateFilterControl;

