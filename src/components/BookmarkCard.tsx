import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Bookmark } from '../api/x';
import { colors } from '../theme';

function formatDate(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function compact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function BookmarkCardBase({ bookmark }: { bookmark: Bookmark }) {
  const { author, media, metrics } = bookmark;
  const preview = media.find((m) => m.url);
  const aspectRatio =
    preview?.width && preview.height
      ? Math.min(Math.max(preview.width / preview.height, 0.75), 2)
      : 16 / 9;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Opens the post on X"
      onPress={() => void Linking.openURL(bookmark.url)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {author?.profileImageUrl ? (
        <Image source={{ uri: author.profileImageUrl }} style={styles.avatar} />
      ) : (
        <View style={[styles.avatar, styles.avatarFallback]}>
          <Text style={styles.avatarInitial}>{(author?.name ?? '?').charAt(0).toUpperCase()}</Text>
        </View>
      )}
      <View style={styles.body}>
        <View style={styles.header}>
          <Text style={styles.name} numberOfLines={1}>
            {author?.name ?? 'Unknown author'}
          </Text>
          {author ? (
            <Text style={styles.handle} numberOfLines={1}>
              @{author.username}
            </Text>
          ) : null}
        </View>
        <Text style={styles.text}>{bookmark.text}</Text>
        {preview?.url ? (
          <View>
            <Image
              source={{ uri: preview.url }}
              style={[styles.media, { aspectRatio }]}
              contentFit="cover"
              transition={150}
            />
            {preview.type !== 'photo' ? (
              <View style={styles.mediaBadge}>
                <Text style={styles.mediaBadgeText}>
                  {preview.type === 'animated_gif' ? 'GIF' : 'Video'}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
        <View style={styles.footer}>
          <Text style={styles.meta}>{formatDate(bookmark.createdAt)}</Text>
          {metrics ? (
            <Text style={styles.meta}>
              {compact(metrics.replies)} replies · {compact(metrics.reposts)} reposts ·{' '}
              {compact(metrics.likes)} likes
            </Text>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

export const BookmarkCard = memo(BookmarkCardBase);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  pressed: { backgroundColor: colors.surface },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface },
  avatarFallback: { alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { color: colors.text, fontWeight: '700', fontSize: 16 },
  body: { flex: 1, gap: 6 },
  header: { flexDirection: 'row', gap: 6, alignItems: 'baseline' },
  name: { color: colors.text, fontWeight: '700', fontSize: 15, flexShrink: 1 },
  handle: { color: colors.muted, fontSize: 14, flexShrink: 1 },
  text: { color: colors.text, fontSize: 15, lineHeight: 21 },
  media: { width: '100%', borderRadius: 14, backgroundColor: colors.surface, marginTop: 4 },
  mediaBadge: {
    position: 'absolute',
    left: 8,
    bottom: 8,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  mediaBadgeText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 4 },
  meta: { color: colors.muted, fontSize: 13 },
});
