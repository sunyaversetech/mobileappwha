import { useState } from 'react';
import { ActivityIndicator, Keyboard, StyleSheet, View } from 'react-native';
import { Card, Icon, MenuRow, TextField } from '@/components/ui';
import { PLACE_ZOOM, type LatLng } from '@/lib/leaflet';
import { MIN_QUERY, usePlaceSearch, type Place } from '@/lib/places';
import { colors, size, spacing } from '@/theme';
import { MapCard, MapPreview } from './MapPreview';

const MAP_H = 200;
/** Close enough to set the pin on a shopfront. */
const PIN_ZOOM = PLACE_ZOOM + 2;

export type AddressPickerProps = {
  label?: string;
  placeholder?: string;
  /** The address picked from the list, with its pin; null until one is. */
  value: Place | null;
  /** Text to start with when there's no picked address yet (e.g. one saved without a pin). */
  defaultText?: string;
  onChange: (place: Place | null) => void;
  /** A finger is on the map, so the page should stop scrolling. */
  onMapTouch?: (on: boolean) => void;
  error?: string;
};

/**
 * Address search with OpenStreetMap suggestions. Only an address picked
 * from the list counts; then a map shows its pin, and dragging the map
 * moves the pin to the exact spot.
 */
export function AddressPicker({ label, placeholder = 'Start typing your street address', value, defaultText = '', onChange, onMapTouch, error }: AddressPickerProps) {
  const [text, setText] = useState(value?.label ?? defaultText);
  const [moved, setMoved] = useState(false);
  const typing = !value || text !== value.label;
  const { places, searching, failed, searched } = usePlaceSearch(typing ? text : '');
  const long = text.trim().length >= MIN_QUERY;

  const type = (t: string) => {
    setText(t);
    setMoved(false);
    if (value) onChange(null);
  };
  const choose = (p: Place) => {
    Keyboard.dismiss();
    setText(p.label);
    setMoved(false);
    onChange(p);
  };
  const move = (c: LatLng) => {
    if (!value) return;
    setMoved(true);
    onChange({ ...value, ...c });
  };

  const note = failed
    ? { error: 'Couldn’t search addresses. Check your connection and try again.' }
    : typing && long && searched && !searching && !places.length
      ? { error: 'No matching address. Try the street number, street and suburb.' }
      : typing && text.trim()
        ? { hint: long ? 'Pick your address from the list' : `Type at least ${MIN_QUERY} letters` }
        : {};

  return (
    <View style={styles.wrap}>
      <TextField
        label={label}
        icon="location"
        value={text}
        onChangeText={type}
        placeholder={placeholder}
        autoComplete="street-address"
        autoCorrect={false}
        error={error ?? note.error}
        hint={note.hint}
        accessibilityHint="Pick a suggestion to use the address"
        right={searching ? <ActivityIndicator size="small" color={colors.inkMuted} /> : value ? <Icon name="check" size={size.iconMd} color="success" strokeWidth={2.6} /> : null}
      />
      {typing && places.length ? (
        <Card padding={0} style={styles.list}>
          {places.map((p, i) => (
            <MenuRow key={p.id} icon="mapPin" iconColor={colors.inkMuted} label={p.title} sub={p.sub} chevron={false} last={i === places.length - 1} onPress={() => choose(p)} style={styles.row} />
          ))}
        </Card>
      ) : null}
      {value ? (
        <MapCard
          title={moved ? 'Pin moved' : 'Is the pin on your door?'}
          sub={moved ? 'Customers get directions to this spot. Your address stays as shown above.' : 'Drag the map until the pin sits on your entrance.'}
          onTouchChange={onMapTouch}
        >
          <MapPreview height={MAP_H} center={value} zoom={PIN_ZOOM} interactive onMove={move} zoomControls hint="Drag map to move the pin" />
        </MapCard>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  list: { overflow: 'hidden' },
  row: { paddingHorizontal: spacing.xl },
});
