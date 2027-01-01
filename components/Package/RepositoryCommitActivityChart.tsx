import { memo } from 'react';
import { View } from 'react-native';

import { Label } from '~/common/styleguide';
import { Tooltip } from '~/components/Tooltip';
import { type ActivityDay, type ActivityWeek } from '~/types';
import { pluralize } from '~/util/strings';
import tw from '~/util/tailwind';

type ChartProps = {
  days: ActivityDay[];
  isLoading: boolean;
};

const WEEKDAYS = [
  { day: 'Sunday', label: '' },
  { day: 'Monday', label: 'Mon' },
  { day: 'Tuesday', label: '' },
  { day: 'Wednesday', label: 'Wed' },
  { day: 'Thursday', label: '' },
  { day: 'Friday', label: 'Fri' },
  { day: 'Saturday', label: '' },
];

const CELL_STYLE = tw`flex aspect-square w-full max-w-3 flex-shrink-0 rounded-[2px]`;

const ACTIVITY_COLORS = {
  light: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
  dark: ['#1d2128', '#0e4429', '#006d32', '#26a641', '#39d353'],
};

function RepositoryCommitActivityChartComponent({ days, isLoading }: ChartProps) {
  const weeks: ActivityWeek[] = isLoading
    ? Array.from({ length: 53 }, (_, index) => ({
        days: [],
        startDate: `loading-${index}`,
      }))
    : getWeeks(days);
  const maxCount = days.reduce((max, day) => Math.max(max, day.count), 0);
  const colors = ACTIVITY_COLORS[tw.prefixMatch('dark') ? 'dark' : 'light'];

  return (
    <View style={tw`gap-2 rounded-lg border border-default p-4 pt-3.5`}>
      <div className="CommitActivityChartContainer" style={tw`w-full`}>
        <View style={tw`mx-auto w-full flex-row items-start gap-1`}>
          <div className="CommitActivityWeekdays" style={tw`w-[25px] flex-col pt-4`}>
            {WEEKDAYS.map(({ day, label }) => (
              <Label
                key={day}
                style={tw`h-2.5 text-[9px] leading-[10px] text-palette-gray4 dark:text-tertiary`}>
                {label}
              </Label>
            ))}
          </div>
          <div className="CommitActivityChartGrid" style={tw`min-w-0 flex-1`}>
            <View style={tw`mb-[0.5px] h-3 flex-row`}>
              {weeks.map(week => (
                <View key={week.startDate} style={tw`relative min-w-0 flex-1`}>
                  {!isLoading && week.month ? (
                    <Label
                      style={tw`absolute -top-0.5 left-0 text-[10px] leading-[12px] text-palette-gray4 dark:text-tertiary`}>
                      {week.month}
                    </Label>
                  ) : null}
                </View>
              ))}
            </View>
            <div className="CommitActivityWeeks" style={tw`flex-row`}>
              {weeks.map(week => (
                <div
                  key={week.startDate}
                  className="CommitActivityWeek"
                  style={tw`min-w-0 flex-1 flex-col`}>
                  {isLoading
                    ? Array.from({ length: 7 }, (_, index) => (
                        <span
                          key={index}
                          aria-hidden="true"
                          className="CommitActivityLoadingCell"
                          style={{
                            ...tw`opacity-50`,
                            ...CELL_STYLE,
                            backgroundColor: colors[0],
                          }}
                        />
                      ))
                    : week.days.map(day => {
                        const intensity =
                          day.count === 0 || maxCount === 0
                            ? 0
                            : Math.min(4, Math.ceil((day.count / maxCount) * 4));
                        const dateLabel = new Date(`${day.date}T00:00:00Z`).toLocaleDateString(
                          'en-US',
                          {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            timeZone: 'UTC',
                          }
                        );

                        if (day.count === 0) {
                          return (
                            <span
                              key={day.date}
                              role="img"
                              aria-label={`No contributions on ${dateLabel}`}
                              style={{ ...CELL_STYLE, backgroundColor: colors[intensity] }}
                            />
                          );
                        }

                        return (
                          <Tooltip
                            key={day.date}
                            sideOffset={2}
                            trigger={
                              <span
                                role="img"
                                aria-label={`${day.count} ${pluralize('commit', day.count)} on ${dateLabel}`}
                                style={{ ...CELL_STYLE, backgroundColor: colors[intensity] }}
                              />
                            }>
                            <Label style={tw`flex font-light text-white`}>
                              {day.count} {pluralize('commit', day.count)}
                            </Label>
                            <Label
                              style={tw`mt-0.5 flex text-[11px] font-light text-palette-gray3 dark:text-secondary`}>
                              {dateLabel}
                            </Label>
                          </Tooltip>
                        );
                      })}
                </div>
              ))}
            </div>
          </div>
        </View>
      </div>
    </View>
  );
}

export const RepositoryCommitActivityChart = memo(RepositoryCommitActivityChartComponent);

function getWeeks(days: ActivityDay[]) {
  const weeks: ActivityWeek[] = [];

  for (let index = 0; index < days.length; index += 7) {
    const weekDays = days.slice(index, index + 7);
    const firstOfMonth = weekDays.find(day => day.date.endsWith('-01'));

    weeks.push({
      days: weekDays,
      month: firstOfMonth
        ? new Date(`${firstOfMonth.date}T00:00:00Z`).toLocaleDateString('en-US', {
            month: 'short',
            timeZone: 'UTC',
          })
        : undefined,
      startDate: weekDays[0].date,
    });
  }

  return weeks;
}
