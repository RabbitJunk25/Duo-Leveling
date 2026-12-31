import * as Clipboard from 'expo-clipboard';
import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Card, Cta, Field, Note, Numbered, Section, Sheet, text } from '../components/kit';
import { confirmDestructive } from '../confirm';
import { useFlow } from '../flow/context';
import { prettyCode } from '../ids';
import { Found, pack, unpack } from '../move';
import { exportSaved } from '../storage';
import type { AppModel } from '../useApp';

function CopyCard({ app }: { app: AppModel }) {
  const [code, setCode] = useState(''); // made ahead: iPhones only let an app copy right after the tap
  const [done, setDone] = useState<'yes' | 'no' | null>(null);
  useEffect(() => {
    exportSaved().then((x) => setCode(pack(x)));
  }, []);
  const copy = () =>
    Clipboard.setStringAsync(code).then(
      (ok) => setDone(ok === false ? 'no' : 'yes'),
      () => setDone('no'),
    );
  const { groupCode } = app.profile!;
  return (
    <Card>
      <Text style={text.title}>Copy from this app</Text>
      <Text style={[text.dim, { marginTop: 4 }]}>
        Your streak, XP, history, goals, journal and settings
        {groupCode ? `, and your party ${prettyCode(groupCode)}. You rejoin it automatically.` : '.'}
      </Text>
      <Cta label="Copy my progress" disabled={!code} onPress={copy} />
      {done === 'yes' ? <Note>Copied. Paste it in the new app, and in a note as a backup.</Note> : null}
      {done === 'no' ? (
        <Field
          label="Your phone didn't let me copy it. Hold your finger on the text, choose Select All, then Copy."
          value={code}
          multiline
          style={{ maxHeight: 180 }}
        />
      ) : null}
      <Text style={[text.dim, { marginTop: 12 }]}>
        Keep the text to yourself. It holds your journal, weight, injuries and party code.
      </Text>
    </Card>
  );
}

/** Takes in what was copied in the old app. The first screen of a new app shows it too. */
export function RestoreCard({ app }: { app: AppModel }) {
  const [typing, setTyping] = useState(false); // the phone didn't let the app read the clipboard
  const [typed, setTyped] = useState('');
  const [found, setFound] = useState<Found | null>(null);
  const [bad, setBad] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const read = (value: string) => {
    const r = unpack(value);
    setFound(typeof r === 'string' ? null : r);
    setBad(typeof r === 'string' ? r : null);
    if (typeof r !== 'string') setTyping(false);
  };
  const paste = async () => {
    const value = await Clipboard.getStringAsync().catch(() => null);
    if (value) return read(value);
    setBad(null);
    setTyping(true);
  };
  const restore = async () => {
    setBusy(true);
    const error = await app.restore(found!);
    if (!error) return; // the app starts again
    setBusy(false);
    setBad(error);
  };
  const ask = () =>
    app.profile
      ? confirmDestructive('Replace your progress?', 'What is in this app now makes way for what you pasted.', 'Replace', restore)
      : restore();

  return (
    <Card>
      <Text style={text.title}>{app.profile ? 'Paste into this app' : 'Already playing?'}</Text>
      <Text style={[text.dim, { marginTop: 4 }]}>
        {app.profile
          ? 'This replaces what is in this app now.'
          : 'In your old app, open Settings, tap Move my progress and copy it. Then paste it here.'}
      </Text>
      {found ? (
        <>
          <Note>
            {`${found.name}, ${found.days} day${found.days === 1 ? '' : 's'} logged${found.groupCode ? `, party ${prettyCode(found.groupCode)}` : ''}`}
          </Note>
          <Cta label="Restore" disabled={busy} onPress={ask} />
        </>
      ) : (
        <Cta quiet label="Paste my progress" onPress={paste} />
      )}
      {typing ? (
        <>
          <Field
            label="I could not reach what you copied. Hold your finger here and choose Paste."
            value={typed}
            onChangeText={setTyped}
            multiline
            style={{ maxHeight: 180 }}
          />
          <Cta quiet label="Read it" disabled={!typed.trim()} onPress={() => read(typed)} />
        </>
      ) : null}
      {bad ? <Note bad>{bad}</Note> : null}
    </Card>
  );
}

const STEPS = [
  'Tap Copy my progress here.',
  'Open the web page in your browser and add it to your Home Screen again.',
  'Open the app from the new icon and tap Paste my progress on its first screen.',
  'Check that your streak and party are there. Then delete the old icon.',
];

export function Move({ app }: { app: AppModel }) {
  const { back } = useFlow();
  return (
    <Sheet title="Move my progress" onBack={back}>
      <CopyCard app={app} />
      <RestoreCard app={app} />
      <Section title="To get a new icon" />
      <Card>
        <Numbered items={STEPS} style={{ marginTop: 0 }} />
        <Text style={[text.dim, { marginTop: 14 }]}>
          Don't use Erase all data in the old app after that: it takes you out of your party. Just delete the icon, and log
          your quests in the new app only.
        </Text>
      </Card>
    </Sheet>
  );
}
