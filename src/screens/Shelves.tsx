import React from 'react';
import { LinkCard, Sheet } from '../components/kit';
import { useFlow } from '../flow/context';

/** What the menu button of the tabs opens: the way to the pages that are not a tab themselves. */
export function Shelves() {
  const { open, back } = useFlow();
  return (
    <Sheet title="Shelves" onBack={back} menu>
      <LinkCard
        icon="gear"
        title="Settings"
        detail="Theme, features, reminder and party"
        onPress={() => open({ kind: 'settings' })}
      />
    </Sheet>
  );
}
