import { useInfiniteQuery } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { Button } from '@/components/button';
import { LoadError, Loading } from '@/components/message';
import { Text } from '@/components/text';
import { space, useColors } from '@/lib/theme';
import type { Note } from './api';
import { notesQuery } from './queries';

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

function Row({ note }: { note: Note }) {
  const colors = useColors();
  return (
    <Link href={{ pathname: '/notes/[id]', params: { id: note.id } }} asChild>
      <Pressable accessibilityRole="link">
        {({ pressed }) => (
          // Link drops a style function on Pressable, so the style is on a view inside it.
          <View style={[styles.row, pressed && { backgroundColor: colors.surface }]}>
            <Text kind="label" numberOfLines={2}>
              {note.title}
            </Text>
            <Text kind="small" color="muted" numberOfLines={1}>
              {[dateFormat.format(new Date(note.updatedAt)), note.body.trim()]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        )}
      </Pressable>
    </Link>
  );
}

export function NoteList() {
  const colors = useColors();
  const [refreshing, setRefreshing] = useState(false);
  const query = useInfiniteQuery(notesQuery);
  if (query.isPending) return <Loading label="Loading your notes" />;
  if (!query.data) return <LoadError error={query.error} onRetry={query.refetch} />;

  async function refresh() {
    setRefreshing(true);
    await query.refetch();
    setRefreshing(false);
  }

  return (
    <FlatList
      testID="notes"
      contentInsetAdjustmentBehavior="automatic"
      data={query.data.pages.flatMap((page) => page.data)}
      keyExtractor={(note) => note.id}
      renderItem={({ item }) => <Row note={item} />}
      ItemSeparatorComponent={() => (
        <View style={[styles.line, { backgroundColor: colors.line }]} />
      )}
      refreshing={refreshing}
      onRefresh={refresh}
      onEndReached={() => {
        if (query.hasNextPage && !query.isFetching) query.fetchNextPage();
      }}
      contentContainerStyle={styles.content}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text>You have no notes yet.</Text>
        </View>
      }
      ListFooterComponent={
        query.isFetchNextPageError ? (
          <View style={styles.empty}>
            <Text>Older notes didn’t load.</Text>
            <Button kind="plain" label="Try again" onPress={() => query.fetchNextPage()} />
          </View>
        ) : query.isFetchingNextPage ? (
          <Loading label="Loading older notes" />
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, width: '100%', maxWidth: 720, alignSelf: 'center' },
  row: { padding: space.medium, gap: 4 },
  line: { height: StyleSheet.hairlineWidth, marginLeft: space.medium },
  empty: { padding: space.large, gap: space.medium, alignItems: 'center' },
});
