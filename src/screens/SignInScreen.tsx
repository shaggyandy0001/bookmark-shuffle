import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '../auth/AuthContext';
import { colors } from '../theme';

export function SignInScreen() {
  const { signIn, startDemo, signInReady, isConfigured, error, redirectUri } = useAuth();
  const canSignIn = isConfigured && signInReady;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Bookmark Shuffle</Text>
        <Text style={styles.subtitle}>
          Scroll through your X bookmarks, or shuffle them to rediscover what you saved.
        </Text>

        <Pressable
          accessibilityRole="button"
          disabled={!canSignIn}
          onPress={() => void signIn()}
          style={({ pressed }) => [
            styles.primary,
            !canSignIn && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.primaryText}>Sign in with X</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={startDemo}
          style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
        >
          <Text style={styles.secondaryText}>Try it with sample bookmarks</Text>
        </Pressable>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {!isConfigured ? (
          <View style={styles.notice}>
            <Text style={styles.noticeTitle}>X client ID not set</Text>
            <Text style={styles.noticeText}>
              Add EXPO_PUBLIC_X_CLIENT_ID to a .env file and restart the dev server. See the
              README for setup steps.
            </Text>
          </View>
        ) : null}

        <View style={styles.setup}>
          <Text style={styles.setupLabel}>Callback URL to register in the X developer portal</Text>
          <Text selectable style={styles.setupValue}>
            {redirectUri}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 },
  title: { color: colors.text, fontSize: 34, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 17, lineHeight: 24, marginBottom: 12 },
  primary: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryText: { color: colors.accentText, fontSize: 17, fontWeight: '700' },
  secondary: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryText: { color: colors.text, fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.4 },
  pressed: { opacity: 0.7 },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20 },
  notice: { backgroundColor: colors.warningBg, borderRadius: 12, padding: 14, gap: 4 },
  noticeTitle: { color: colors.warningText, fontWeight: '700', fontSize: 15 },
  noticeText: { color: colors.warningText, fontSize: 14, lineHeight: 20 },
  setup: { marginTop: 8, gap: 4 },
  setupLabel: { color: colors.muted, fontSize: 13 },
  setupValue: { color: colors.text, fontSize: 13, fontFamily: 'Courier' },
});
