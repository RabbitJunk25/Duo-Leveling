import React from 'react';
import { EquipmentCard } from '../components/EquipmentCard';
import type { IconName } from '../components/icons';
import { Card, IconBox, LinkCard, ListRow, Sheet } from '../components/kit';
import { SheetPage, useFlow } from '../flow/context';
import { colors } from '../theme';
import type { AppModel } from '../useApp';

const PAGES: { icon: IconName; title: string; detail: string; page: SheetPage }[] = [
  { icon: 'trophy', title: 'Stats and trophies', detail: 'Your radar chart, rank and badges', page: { kind: 'stats' } },
  { icon: 'calendar', title: 'Calendar', detail: 'Every day of your season', page: { kind: 'calendar' } },
  { icon: 'journal', title: 'Journal', detail: 'Notes and extra workouts', page: { kind: 'journal' } },
  { icon: 'shield', title: 'Body and injuries', detail: 'Weight, height, BMI and recovery quests', page: { kind: 'coach', page: 'Body' } },
];

/** What the menu button of the tabs opens: the way to the pages that are not a tab themselves. */
export function Shelves({ app }: { app: AppModel }) {
  const { open, back } = useFlow();
  return (
    <Sheet title="Shelves" onBack={back} menu>
      <Card style={{ paddingVertical: 4 }}>
        {PAGES.map((x, i) => (
          <ListRow
            key={x.title}
            first={!i}
            title={x.title}
            detail={x.detail}
            left={<IconBox name={x.icon} />}
            onPress={() => open(x.page)}
          />
        ))}
      </Card>
      <LinkCard
        icon="shield"
        tint={colors.success}
        title="Train safely"
        detail="Warm up, build up slowly, know when to stop"
        onPress={() => open({ kind: 'safety' })}
      />
      <LinkCard
        icon="gear"
        title="Settings"
        detail="Layout, reminder, player and party"
        onPress={() => open({ kind: 'settings' })}
      />
      <EquipmentCard app={app} />
    </Sheet>
  );
}
