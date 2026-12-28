import { StatusBar } from 'expo-status-bar';
import { ChakraPetch_600SemiBold, ChakraPetch_700Bold, useFonts } from '@expo-google-fonts/chakra-petch';
import React, { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { iconFont } from './src/components/icons';
import { bleed } from './src/components/TabBar';
import { Celebration } from './src/flow/Celebration';
import { Arrival, Flow, FlowContext, SheetPage, Tab } from './src/flow/context';
import { say } from './src/flow/speech';
import { VoicePlayer } from './src/flow/VoicePlayer';
import { SlideCard, SLIDES } from './src/flow/SlideCard';
import { Tabs, TabsHandle } from './src/flow/Tabs';
import { Train } from './src/flow/Train';
import { alertsVisit } from './src/push';
import { AlertsPage } from './src/screens/AlertsPage';
import { Onboarding } from './src/screens/Onboarding';
import { SheetView } from './src/sheets';
import { colors } from './src/theme';
import { useAppUpdate } from './src/updates';
import { useApp } from './src/useApp';
import { useGame } from './src/useGame';

const visit = alertsVisit();

/** A page above the tabs. `leaving`: it was closed, but is still sliding away. */
type Open = { key: number; page: SheetPage; leaving?: boolean };
const slides = (page: SheetPage) => SLIDES && (page.kind === 'shelves' || page.kind === 'settings');

export default function App() {
  const app = useApp();
  const game = useGame(app);
  const update = useAppUpdate();
  const [fontsLoaded, fontError] = useFonts({ ChakraPetch_600SemiBold, ChakraPetch_700Bold, ...iconFont });
  const [training, setTraining] = useState(false);
  const [sheets, setSheets] = useState<Open[]>([]);
  const nextKey = useRef(1);
  const step = training ? undefined : game.steps[0];
  const covered = training || !!step;

  const tabs = useRef<TabsHandle>(null);
  const go = useCallback((to: Tab, with_?: Arrival) => {
    setSheets((s) => (s.length ? [] : s));
    tabs.current?.go(to, with_);
  }, []);
  const open = useCallback((page: SheetPage) => {
    const key = nextKey.current++;
    setSheets((s) => [...s, { key, page }]);
  }, []);
  const back = useCallback(
    () =>
      setSheets((s) => {
        const top = s.findLast((x) => !x.leaving);
        if (!top) return s;
        return slides(top.page) ? s.map((x) => (x === top ? { ...x, leaving: true } : x)) : s.filter((x) => x !== top);
      }),
    [],
  );
  const gone = (key: number) => setSheets((s) => s.filter((x) => x.key !== key));
  const shown = sheets.filter((x) => !x.leaving);
  const hides = sheets.some((x) => !slides(x.page)); // the tabs can't be seen at all
  const healthy = app.fit.health === 'ok';

  const flow = useMemo<Flow>(
    () => ({
      ...game,
      covered,
      open,
      back,
      go,
      train: () => {
        say('Get ready'); // iPhones only allow speech that starts from a tap
        setTraining(true);
      },
      startSession: (day) => {
        if (!healthy) return open({ kind: 'health', day });
        say('Get ready');
        open({ kind: 'session', day });
      },
    }),
    [game, covered, open, back, go, healthy],
  );

  // Android's back button closes the page on top, then returns to Today. This listener has to be the first one:
  // the latest is asked first, so training and celebrations can answer before it does.
  const onBack = useRef<() => boolean>(() => false);
  onBack.current = () => {
    if (shown.length) back();
    else if (tabs.current && tabs.current.tab() !== 'today') go('today');
    else return false;
    return true;
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => onBack.current());
    return () => sub.remove();
  }, []);

  let body: ReactNode;
  if (!app.ready || !(fontsLoaded || fontError)) body = <ActivityIndicator color={colors.glow} style={{ flex: 1 }} />;
  else if (visit) body = <AlertsPage {...visit} />;
  else if (!app.profile) body = <Onboarding app={app} />;
  else
    body = (
      <FlowContext.Provider value={flow}>
        <View style={styles.fill} {...hidden(training || !!step)}>
          <Layer flow={flow} under={shown.length > 0} rests={hides} style={covered || hides ? null : bleed}>
            {update.state === 'ready' || update.state === 'install' ? (
              <Pressable style={styles.update} onPress={update.apply} accessibilityRole="button">
                <Text style={styles.updateText}>
                  {update.state === 'ready'
                    ? 'New version ready. Tap to restart.'
                    : 'New version. Tap to download and install.'}
                </Text>
              </Pressable>
            ) : null}
            <Tabs ref={tabs} app={app} />
          </Layer>
          {sheets.map(({ key, page, leaving }) => {
            const under = !leaving && key !== shown.at(-1)?.key;
            const view = <SheetView page={page} app={app} update={update} />;
            return slides(page) ? (
              <SlideCard key={key} leaving={!!leaving} onGone={() => gone(key)}>
                <Layer flow={flow} under={under || !!leaving} rests={under}>
                  {view}
                </Layer>
              </SlideCard>
            ) : (
              <Layer key={key} flow={flow} under={under} sheet>
                {view}
              </Layer>
            );
          })}
        </View>
        {training ? (
          <Train
            app={app}
            today={game.me.today}
            onClose={(result) => {
              setTraining(false);
              if (result) game.celebrate(result);
            }}
          />
        ) : null}
        <VoicePlayer />
        {step ? <Celebration key={step.kind} step={step} abs={app.profile.abExercise} onNext={game.next} /> : null}
      </FlowContext.Provider>
    );

  return (
    <SafeAreaProvider>
      {/* On the web the page itself pads for the notch and home indicator (see public/index.html). */}
      <SafeAreaView style={styles.root} edges={Platform.OS === 'web' ? [] : ['top', 'bottom']}>
        <StatusBar style="light" />
        {body}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

/** Keeps screen readers and the keyboard out of what is under something else. */
const hidden = (under: boolean) =>
  Platform.OS === 'web'
    ? { inert: under }
    : ({ importantForAccessibility: under ? 'no-hide-descendants' : 'auto' } as const);

/** The tabs, or one full-screen page. Whatever is under another one keeps its state, but rests and can't be reached. */
function Layer({
  flow,
  under,
  rests = under,
  sheet,
  style,
  children,
}: {
  flow: Flow;
  under: boolean;
  rests?: boolean; // nothing of it can be seen, so its drawings can go
  sheet?: boolean;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}) {
  const value = useMemo(() => (rests ? { ...flow, covered: true } : flow), [flow, rests]);
  return (
    <View style={[sheet ? styles.sheet : styles.fill, style]} {...hidden(under)}>
      <FlowContext.Provider value={value}>{children}</FlowContext.Provider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  fill: { flex: 1 },
  sheet: { ...StyleSheet.absoluteFill, backgroundColor: colors.bg },
  update: { backgroundColor: colors.success, paddingVertical: 12, paddingHorizontal: 16 },
  updateText: { color: colors.bg, fontSize: 15, fontWeight: '700', textAlign: 'center' },
});
