import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MAX_PLACES } from '../fit/data';
import { savePlace } from '../fit/edit';
import { kitText } from '../fit/week';
import { useFlow } from '../flow/context';
import { uuid } from '../ids';
import { colors, display } from '../theme';
import type { AppModel } from '../useApp';
import { Icon } from './icons';
import { Card, Section } from './kit';

/** The places where you train and what you have there. The plan only picks exercises that fit. */
export function EquipmentCard({ app }: { app: AppModel }) {
  const { open } = useFlow();
  const { fit, setFit } = app;
  const addPlace = () => {
    const id = uuid();
    setFit((f) => savePlace(f, { id, name: 'New place', kit: [], weights: {} }));
    open({ kind: 'kit', id });
  };
  return (
    <>
      <Section
        title="Your equipment"
        action={fit.places.length < MAX_PLACES ? 'Add a place' : undefined}
        onAction={addPlace}
      />
      <Card style={{ paddingVertical: 4 }}>
        {fit.places.map((p, i) => (
          <Pressable
            key={p.id}
            onPress={() => open({ kind: 'kit', id: p.id })}
            accessibilityRole="button"
            style={[s.place, i > 0 && s.hair]}
          >
            <View style={s.top}>
              <Text style={s.name}>{p.name}</Text>
              <Icon name="go" size={18} color={colors.textDim} />
            </View>
            <Text style={s.kit}>{kitText(fit, p)}</Text>
          </Pressable>
        ))}
      </Card>
    </>
  );
}

const s = StyleSheet.create({
  place: { paddingVertical: 13 },
  hair: { borderTopWidth: 1, borderColor: colors.hair },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  name: { flex: 1, color: colors.text, fontFamily: display, fontSize: 16, lineHeight: 21 },
  kit: { color: colors.textDim, fontSize: 14, lineHeight: 20, marginTop: 4 },
});
