import { useCallback, useEffect, useRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Bookmark } from '../api/x';
import { useAuth } from '../auth/AuthContext';
import { BookmarkCard } from '../components/BookmarkCard';
import { useBookmarks } from '../hooks/useBookmarks';
import { colors } from '../theme';

const keyExtractor = (item: Bookmark) => item.id;
const renderItem = ({ item }: { item: Bookmark }) => <BookmarkCard bookmark={item} />;

export function FeedScreen() {
  const { user, status, signOut } = useAuth();
  const feed = useBookmarks();
  const listRef = useRef<FlatList<Bookmark>>(null);
  const isDemo = status === 'demo';

  // Jump back to the top whenever the order changes.
  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [feed.shuffleSeed]);

  const onSignOut = useCallback(async () => {
    await feed.clearCache();
    await signOut();
  }, [feed, signOut]);

  const loadingAll = feed.busy === 'all';

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.title}>Bookmarks</Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {isDemo ? 'Sample data' : `@${user?.username ?? ''}`} · {feed.total} loaded
            {feed.hasMore ? ', more available' : ''}
          </Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => void onSignOut()} hitSlop={8}>
          <Text style={styles.signOut}>{isDemo ? 'Exit' : 'Sign out'}</Text>
        </Pressable>
      </View>

      <View style={styles.toolbar}>
        <Pressable
          accessibilityRole="switch"
          accessibilityState={{ checked: feed.isShuffled, busy: loadingAll }}
          disabled={loadingAll || feed.total === 0}
          onPress={() => void feed.toggleShuffle()}
          style={({ pressed }) => [
            styles.chip,
            feed.isShuffled && styles.chipOn,
            (pressed || loadingAll) && styles.pressed,
          ]}
        >
          {loadingAll ? <ActivityIndicator size="small" color={colors.text} /> : null}
          <Text style={[styles.chipText, feed.isShuffled && styles.chipTextOn]}>
            {loadingAll
              ? 'Loading all bookmarks…'
              : feed.isShuffled
                ? 'Shuffle: on'
                : 'Shuffle: off'}
          </Text>
        </Pressable>
        {feed.isShuffled ? (
          <Pressable
            accessibilityRole="button"
            onPress={feed.reshuffle}
            style={({ pressed }) => [styles.chip, pressed && styles.pressed]}
          >
            <Text style={styles.chipText}>Reshuffle</Text>
          </Pressable>
        ) : null}
      </View>

      {feed.error ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>{feed.error}</Text>
          {feed.isShuffled && feed.hasMore ? (
            <Text style={styles.bannerText}>
              Shuffling the {feed.total} bookmarks loaded so far.
            </Text>
          ) : null}
        </View>
      ) : null}

      <FlatList
        ref={listRef}
        data={feed.bookmarks}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        onEndReached={feed.loadMore}
        onEndReachedThreshold={0.6}
        initialNumToRender={8}
        windowSize={9}
        contentContainerStyle={feed.bookmarks.length === 0 ? styles.emptyContainer : undefined}
        refreshControl={
          <RefreshControl
            refreshing={feed.busy === 'refreshing'}
            onRefresh={() => void feed.refresh()}
            tintColor={colors.muted}
            enabled={!isDemo}
          />
        }
        ListEmptyComponent={
          feed.busy === 'initial' ? (
            <ActivityIndicator color={colors.muted} />
          ) : (
            <Text style={styles.empty}>
              {feed.error
                ? 'Pull down to try again.'
                : 'No bookmarks yet. Save a post on X, then pull down to refresh.'}
            </Text>
          )
        }
        ListFooterComponent={
          feed.busy === 'more' ? (
            <ActivityIndicator style={styles.footer} color={colors.muted} />
          ) : feed.bookmarks.length > 0 && !feed.hasMore ? (
            <Text style={styles.end}>That is all {feed.total} bookmarks.</Text>
          ) : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 12,
  },
  headerText: { flex: 1 },
  title: { color: colors.text, fontSize: 24, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 2 },
  signOut: { color: colors.accent, fontSize: 15, fontWeight: '600' },
  toolbar: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.text, fontSize: 15, fontWeight: '600' },
  chipTextOn: { color: colors.accentText },
  pressed: { opacity: 0.6 },
  banner: { backgroundColor: colors.warningBg, paddingHorizontal: 16, paddingVertical: 10, gap: 4 },
  bannerText: { color: colors.warningText, fontSize: 14, lineHeight: 20 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center', padding: 32 },
  empty: { color: colors.muted, fontSize: 15, textAlign: 'center', lineHeight: 22 },
  footer: { paddingVertical: 24 },
  end: { color: colors.muted, textAlign: 'center', paddingVertical: 28, fontSize: 13 },
});
