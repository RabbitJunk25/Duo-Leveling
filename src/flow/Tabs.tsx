import React, { ComponentRef, memo, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { TabBar } from '../components/TabBar';
import { TabHeader } from '../components/TabHeader';
import { rest } from '../fx/rest';
import { Party } from '../screens/Party';
import { Plan } from '../screens/Plan';
import { Progress } from '../screens/Progress';
import { Today } from '../screens/Today';
import { colors } from '../theme';
import type { AppModel } from '../useApp';
import type { Arrival, Tab } from './context';
import { pageStyle, trackStyle, useSwipe } from './useSwipe';

const TABS: { key: Tab; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'plan', label: 'Plan' },
  { key: 'party', label: 'Party' },
  { key: 'progress', label: 'Progress' },
];

/** One tab. It is only drawn again when something on it changes, not when another one opens. */
const TabPage = memo(function TabPage({ tab, app, arrival }: { tab: Tab; app: AppModel; arrival?: Arrival | null }) {
  if (tab === 'today') return <Today app={app} />;
  if (tab === 'plan') return <Plan app={app} note={arrival?.note} />;
  if (tab === 'party') return <Party app={app} hit={arrival?.hit} />;
  return <Progress app={app} />;
});

export interface TabsHandle {
  go: (to: Tab, arrival?: Arrival) => void;
  tab: () => Tab;
}

/** The tabs and their bar. The open tab is known here and not in App, so changing it leaves the rest of the app alone. */
export function Tabs({ app, ref }: { app: AppModel; ref: React.Ref<TabsHandle> }) {
  const [tab, setTab] = useState<Tab>('today');
  const [arrival, setArrival] = useState<Arrival | null>(null);
  const at = TABS.findIndex((t) => t.key === tab);
  const track = useRef<ComponentRef<typeof View>>(null);

  const go = useCallback((to: Tab, with_?: Arrival) => {
    setArrival(with_ ?? null);
    setTab(to);
  }, []);
  useImperativeHandle(ref, () => ({ go, tab: () => tab }), [go, tab]);

  // The tabs beside the open one are made ready once the app has nothing else to do, so a swipe finds them there.
  const [made, setMade] = useState<number[]>([at]);
  useEffect(() => {
    if (Platform.OS !== 'web') return setMade([at]);
    let timer: ReturnType<typeof setTimeout>;
    const later = () => {
      timer = setTimeout(() => (rest.sliding ? later() : setMade([at - 1, at, at + 1])), 350);
    };
    later();
    return () => clearTimeout(timer);
  }, [at]);
  const need = useCallback((i: number) => setMade((m) => (m.includes(i) ? m : [...m, i])), []);

  // The title and the bar already name the tab a swipe is heading for, so they don't lag behind the finger.
  const [aim, setAim] = useState<number | null>(null);
  const named = aim === null ? tab : TABS[aim].key;

  useSwipe(track, { at, count: TABS.length, onNeed: need, onAim: setAim, onChange: (to) => go(TABS[to].key) });

  return (
    <>
      <TabHeader app={app} tab={named} />
      <View style={s.pages} id="tabs">
        <View ref={track} style={[s.fill, trackStyle]}>
          {TABS.map(({ key }, i) =>
            i === at || made.includes(i) ? (
              <View key={key} style={[s.page, pageStyle(i - at)]} {...(Platform.OS === 'web' ? { inert: i !== at } : null)}>
                <TabPage tab={key} app={app} arrival={i === at ? arrival : null} />
              </View>
            ) : null,
          )}
        </View>
      </View>
      <TabBar tabs={TABS} value={tab} lit={named} onChange={go} />
    </>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  pages: { flex: 1, overflow: 'hidden', backgroundColor: colors.bg },
  page: { ...StyleSheet.absoluteFill, overflow: 'hidden', backgroundColor: colors.bg },
});
