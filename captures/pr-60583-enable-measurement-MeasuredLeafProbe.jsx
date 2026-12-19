/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @format
 */

// RNTester's root for the probe: two `RNTMeasuredLeaf`s, each beside a control
// that lays out the same on every build.
//
// - The props row: from 1.5 s after mount, `contentHeight` toggles between 40
//   and 120 every 0.8 s, five times, ending at 120; the grey control takes the
//   same height as its style.
// - The font row: a leaf of `contentHeight` 60 that `scalesWithFont`, beside a
//   text that the font scale resizes.
//
// The texts under the rows read each leaf's laid-out height, the font scale and
// the phase, by testID, for the capture to wait on and check.

import * as React from 'react';
import {useEffect, useMemo, useState} from 'react';
import {StyleSheet, Text, View, useWindowDimensions} from 'react-native';
import * as NativeComponentRegistry from 'react-native/Libraries/NativeComponent/NativeComponentRegistry';

const VARIANT = 'unset';

const MeasuredLeaf = NativeComponentRegistry.get('RNTMeasuredLeaf', () => ({
  uiViewClassName: 'RNTMeasuredLeaf',
  validAttributes: {contentHeight: true, scalesWithFont: true},
}));

const SHORT = 40;
const TALL = 120;
const FIRST_TOGGLE_MS = 1500;
const TOGGLE_MS = 800;
const TOGGLES = 5;

function heightReader(setHeight) {
  return event => setHeight(Math.round(event.nativeEvent.layout.height));
}

function Readout({testID, value}) {
  return (
    <Text testID={testID} style={styles.readout}>
      {String(value)}
    </Text>
  );
}

function FontScaleReadout() {
  const {fontScale} = useWindowDimensions();
  return <Readout testID="font-scale" value={fontScale} />;
}

const FontRow = React.memo(function FontRow({onLeafLayout, onTextLayout}) {
  return (
    <View testID="font-row" style={styles.row}>
      <Text style={styles.glyphs} onLayout={onTextLayout}>
        Aa
      </Text>
      <View style={styles.leafColumn} onLayout={onLeafLayout}>
        <MeasuredLeaf
          contentHeight={60}
          scalesWithFont={true}
          style={styles.leaf}
        />
      </View>
    </View>
  );
});

export default function MeasuredLeafProbe() {
  const [toggles, setToggles] = useState(0);
  const [propsLeafHeight, setPropsLeafHeight] = useState(0);
  const [fontLeafHeight, setFontLeafHeight] = useState(0);
  const [textHeight, setTextHeight] = useState(0);

  useEffect(() => {
    let interval = null;
    const start = setTimeout(() => {
      setToggles(1);
      interval = setInterval(
        () => setToggles(count => Math.min(count + 1, TOGGLES)),
        TOGGLE_MS,
      );
    }, FIRST_TOGGLE_MS);
    return () => {
      clearTimeout(start);
      if (interval != null) {
        clearInterval(interval);
      }
    };
  }, []);

  const contentHeight = toggles % 2 === 1 ? TALL : SHORT;
  const onPropsLeafLayout = useMemo(() => heightReader(setPropsLeafHeight), []);
  const onFontLeafLayout = useMemo(() => heightReader(setFontLeafHeight), []);
  const onTextLayout = useMemo(() => heightReader(setTextHeight), []);

  return (
    <View style={styles.root}>
      <View testID="props-row" style={styles.row}>
        <View style={[styles.control, {height: contentHeight}]} />
        <View style={styles.leafColumn} onLayout={onPropsLeafLayout}>
          <MeasuredLeaf
            contentHeight={contentHeight}
            scalesWithFont={false}
            style={styles.leaf}
          />
        </View>
      </View>
      <FontRow onLeafLayout={onFontLeafLayout} onTextLayout={onTextLayout} />
      <View style={styles.readouts}>
        <Readout testID="variant" value={VARIANT} />
        <Readout
          testID="phase"
          value={toggles === TOGGLES ? 'done' : `toggle ${toggles}`}
        />
        <Readout testID="props-leaf-height" value={propsLeafHeight} />
        <Readout testID="font-leaf-height" value={fontLeafHeight} />
        <Readout testID="text-height" value={textHeight} />
        <FontScaleReadout />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingTop: 160,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    gap: 48,
    height: 200,
  },
  control: {
    width: 80,
    backgroundColor: '#9e9e9e',
  },
  glyphs: {
    paddingHorizontal: 8,
    fontSize: 12,
    color: '#212121',
    backgroundColor: '#e0e0e0',
  },
  leafColumn: {
    width: 80,
  },
  leaf: {
    width: 80,
    backgroundColor: '#1565c0',
  },
  readouts: {
    position: 'absolute',
    left: 24,
    bottom: 120,
  },
  readout: {
    fontSize: 12,
    color: '#757575',
  },
});
