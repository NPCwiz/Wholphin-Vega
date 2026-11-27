// SPDX-License-Identifier: GPL-2.0-only
// A titled horizontal row of cards, like Wholphin's home rows.
import type {BaseItemDto} from '@jellyfin/sdk/lib/generated-client/models';
import React from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import {sizes} from '../theme';
import {CardShape, ItemCard} from './ItemCard';
import {Text} from './Text';

export function ItemRow({
  title,
  items,
  shape,
  onPress,
  onFocusItem,
  preferredFocus,
}: {
  title: string;
  items: BaseItemDto[];
  shape: CardShape;
  onPress: (item: BaseItemDto) => void;
  onFocusItem?: (item: BaseItemDto) => void;
  preferredFocus?: boolean;
}) {
  if (items.length === 0) {
    return null;
  }
  return (
    <View style={styles.row}>
      <Text variant="heading" style={styles.title}>
        {title}
      </Text>
      <FlatList
        horizontal
        data={items}
        keyExtractor={(i, idx) => i.Id ?? String(idx)}
        renderItem={({item, index}) => (
          <ItemCard
            item={item}
            shape={shape}
            onPress={onPress}
            onFocus={onFocusItem}
            preferredFocus={preferredFocus && index === 0}
          />
        )}
        contentContainerStyle={styles.content}
        showsHorizontalScrollIndicator={false}
        initialNumToRender={8}
        windowSize={5}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {marginBottom: 32},
  title: {marginBottom: 12, marginLeft: 8},
  content: {paddingHorizontal: 8, paddingVertical: 16},
});
