import ContentLoader from 'react-content-loader';
import { ScrollView, View } from 'react-native';

import { Label } from '~/common/styleguide';
import { Tooltip } from '~/components/Tooltip';
import { type ActivityDay } from '~/types';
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

const CELL_SIZE = 12;
const CELL_GAP = 3;
const WEEK_WIDTH = CELL_SIZE + CELL_GAP;
const CELL_STYLE = {
  borderRadius: 2,
  display: 'block',
  flexShrink: 0,
  height: CELL_SIZE,
  width: CELL_SIZE,
};

const ACTIVITY_COLORS = {
  light: ['#ebedf0', '#9be9a8', '#40c463', '#30a14e', '#216e39'],
  dark: ['#1d2128', '#0e4429', '#006d32', '#26a641', '#39d353'],
};

export function RepositoryCommitActivityChart({ days, isLoading }: ChartProps) {
  if (isLoading) {
    const chartWidth = 53 * WEEK_WIDTH - CELL_GAP;

    return (
      <View style={tw`mx-auto mt-1 flex-row items-start gap-1`}>
        <View style={{ width: 25, paddingTop: 16, gap: CELL_GAP }}>
          {WEEKDAYS.map(({ day, label }) => (
            <Label
              key={day}
              style={tw`h-2.5 text-[9px] leading-[10px] text-palette-gray4 dark:text-tertiary`}>
              {label}
            </Label>
          ))}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={tw`flex-1`}
          contentContainerStyle={{ width: chartWidth }}>
          <ContentLoader
            width={chartWidth}
            height={117}
            viewBox={`0 0 ${chartWidth} 117`}
            backgroundColor={tw.prefixMatch('dark') ? '#2a2e36' : '#f3f3f3'}
            foregroundColor={tw.prefixMatch('dark') ? '#383c42' : '#ecebeb'}>
            {Array.from({ length: 53 * 7 }, (_, index) => (
              <rect
                key={index}
                x={Math.floor(index / 7) * WEEK_WIDTH}
                y={15 + (index % 7) * WEEK_WIDTH}
                width={CELL_SIZE}
                height={CELL_SIZE}
                rx={2}
              />
            ))}
          </ContentLoader>
        </ScrollView>
      </View>
    );
  }

  const weeks = getWeeks(days);
  const chartWidth = Math.max(0, weeks.length * WEEK_WIDTH - CELL_GAP);
  const maxCount = days.reduce((max, day) => Math.max(max, day.count), 0);
  const colors = ACTIVITY_COLORS[tw.prefixMatch('dark') ? 'dark' : 'light'];

  return (
    <View style={tw`mx-auto mt-1 flex-row items-start gap-1`}>
      <View style={{ width: 25, paddingTop: 16, gap: CELL_GAP }}>
        {WEEKDAYS.map(({ day, label }) => (
          <Label
            key={day}
            style={tw`h-2.5 text-[9px] leading-[10px] text-palette-gray4 dark:text-tertiary`}>
            {label}
          </Label>
        ))}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={tw`flex-1`}
        contentContainerStyle={{ width: chartWidth }}>
        <View style={{ width: chartWidth }}>
          <View style={{ height: 12, position: 'relative', width: chartWidth }}>
            {weeks.map((week, index) =>
              week.month ? (
                <Label
                  key={`${week.startDate}-month`}
                  style={[
                    tw`absolute top-0 text-[10px] leading-[12px] text-palette-gray4 dark:text-tertiary`,
                    { left: index * WEEK_WIDTH },
                  ]}>
                  {week.month}
                </Label>
              ) : null
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: CELL_GAP, marginTop: CELL_GAP }}>
            {weeks.map(week => (
              <View
                key={week.startDate}
                style={{ flexDirection: 'column', gap: CELL_GAP, width: CELL_SIZE }}>
                {week.days.map(day => {
                  const intensity =
                    day.count === 0 || maxCount === 0
                      ? 0
                      : Math.min(4, Math.ceil((day.count / maxCount) * 4));
                  const dateLabel = new Date(`${day.date}T00:00:00Z`).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    timeZone: 'UTC',
                  });

                  if (day.count === 0) {
                    return (
                      <Tooltip
                        key={day.date}
                        sideOffset={2}
                        trigger={
                          <span
                            role="img"
                            aria-label={`No contributions on ${dateLabel}`}
                            style={{
                              backgroundColor: colors[intensity],
                              ...CELL_STYLE,
                            }}
                          />
                        }>
                        <Label style={tw`flex font-light`}>No contributions</Label>
                        <Label style={tw`mt-0.5 flex text-[11px] font-light text-secondary`}>
                          {dateLabel}
                        </Label>
                      </Tooltip>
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
                          style={{
                            backgroundColor: colors[intensity],
                            ...CELL_STYLE,
                          }}
                        />
                      }>
                      <Label style={tw`flex font-light`}>
                        {day.count} {pluralize('commit', day.count)}
                      </Label>
                      <Label style={tw`mt-0.5 flex text-[11px] font-light text-secondary`}>
                        {dateLabel}
                      </Label>
                    </Tooltip>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function getWeeks(days: ActivityDay[]) {
  const weeks: { days: ActivityDay[]; month?: string; startDate: string }[] = [];

  for (let index = 0; index < days.length; index += 7) {
    const weekDays = days.slice(index, index + 7);
    const firstOfMonth = weekDays.find(day => day.date.endsWith('-01'));
    const monthDate = firstOfMonth ?? (index === 0 ? weekDays[0] : undefined);

    weeks.push({
      days: weekDays,
      month: monthDate
        ? new Date(`${monthDate.date}T00:00:00Z`).toLocaleDateString('en-US', {
            month: 'short',
            timeZone: 'UTC',
          })
        : undefined,
      startDate: weekDays[0].date,
    });
  }

  return weeks;
}
