import { useMemo, type ReactNode } from "react";
import { Text, View } from "react-native";
import { Tabs } from "expo-router";
import { Activity, Dumbbell, MessageSquare, Users } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useConversations } from "../../src/api/message.api";
import { useMyClients, useTrainerActivity } from "../../src/api/trainer.api";
import { FloatingProfileButton } from "../../src/components/ui/FloatingProfileButton";
import { useThemeColors } from "../../src/store/theme.store";

const PROFILE_BUTTON_ROUTES = [
  "/",
  "/activity",
  "/messages",
  "/routines",
  "/ai",
] as const;

function TabIconWithBadge({
  icon,
  count,
  badgeBg,
  badgeFg,
}: {
  icon: ReactNode;
  count: number;
  badgeBg: string;
  badgeFg: string;
}) {
  return (
    <View className="relative">
      {icon}
      {count > 0 ? (
        <View
          style={{
            position: "absolute",
            top: -4,
            right: -8,
            minWidth: 16,
            height: 16,
            borderRadius: 8,
            paddingHorizontal: 4,
            backgroundColor: badgeBg,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text
            style={{
              color: badgeFg,
              fontSize: 10,
              fontWeight: "700",
              fontVariant: ["tabular-nums"],
            }}
          >
            {count > 9 ? "9+" : count}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export default function TrainerTabsLayout() {
  const themeColors = useThemeColors();
  const insets = useSafeAreaInsets();
  const activityQuery = useTrainerActivity();
  const clientsQuery = useMyClients();
  const conversationsQuery = useConversations();

  const pendingReviewsCount =
    activityQuery.data?.summary.pending_reviews_count ?? 0;

  const pendingClientsCount = useMemo(
    () =>
      (clientsQuery.data ?? []).filter((client) => client.status === "PENDING")
        .length,
    [clientsQuery.data],
  );

  const totalUnread = useMemo(
    () =>
      (conversationsQuery.data ?? []).reduce(
        (sum, conv) => sum + (conv.unread_count > 0 ? conv.unread_count : 0),
        0,
      ),
    [conversationsQuery.data],
  );

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: themeColors.accent,
          tabBarInactiveTintColor: themeColors.textSecondary,
          tabBarStyle: {
            backgroundColor: themeColors.card,
            borderTopColor: themeColors.border,
            borderTopWidth: 1,
            height: 60 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 10),
            paddingTop: 6,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: "600",
          },
          sceneStyle: {
            backgroundColor: themeColors.background,
          },
        }}
      >
        <Tabs.Screen
          name="activity"
          options={{
            title: "Actividad",
            tabBarIcon: ({ color, size }) => (
              <TabIconWithBadge
                icon={<Activity size={size} color={color} />}
                count={pendingReviewsCount}
                badgeBg={themeColors.accent}
                badgeFg={themeColors.accentForeground}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="index"
          options={{
            title: "Clientes",
            tabBarIcon: ({ color, size }) => (
              <TabIconWithBadge
                icon={<Users size={size} color={color} />}
                count={pendingClientsCount}
                badgeBg={themeColors.warning}
                badgeFg="#FFFFFF"
              />
            ),
          }}
        />
        <Tabs.Screen
          name="routines"
          options={{
            title: "Rutinas",
            tabBarIcon: ({ color, size }) => (
              <Dumbbell size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="messages"
          options={{
            title: "Mensajes",
            tabBarIcon: ({ color, size }) => (
              <TabIconWithBadge
                icon={<MessageSquare size={size} color={color} />}
                count={totalUnread}
                badgeBg={themeColors.accent}
                badgeFg={themeColors.accentForeground}
              />
            ),
          }}
        />
        <Tabs.Screen name="ai" options={{ href: null }} />
        <Tabs.Screen name="profile" options={{ href: null }} />
        <Tabs.Screen
          name="settings"
          options={{ href: null, tabBarStyle: { display: "none" } }}
        />
        <Tabs.Screen name="client/[id]" options={{ href: null }} />
        <Tabs.Screen
          name="chat/[userId]"
          options={{ href: null, tabBarStyle: { display: "none" } }}
        />
        <Tabs.Screen
          name="routine-studio"
          options={{ href: null, tabBarStyle: { display: "none" } }}
        />
        <Tabs.Screen
          name="exercise/[id]"
          options={{ href: null, tabBarStyle: { display: "none" } }}
        />
        <Tabs.Screen name="subscriptions" options={{ href: null }} />
      </Tabs>
      <FloatingProfileButton visibleOn={PROFILE_BUTTON_ROUTES} />
    </View>
  );
}
