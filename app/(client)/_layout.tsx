import { View } from "react-native";
import { Tabs } from "expo-router";
import { Dumbbell, House, Sparkles, Users } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FloatingProfileButton } from "../../src/components/ui/FloatingProfileButton";
import { useThemeColors } from "../../src/store/theme.store";

const PROFILE_BUTTON_ROUTES = [
  "/workouts",
  "/find-trainer",
  "/ai",
] as const;

export default function ClientTabsLayout() {
  const themeColors = useThemeColors();
  const insets = useSafeAreaInsets();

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
          name="index"
          options={{
            title: "Inicio",
            tabBarIcon: ({ color, size }) => (
              <House size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="workouts"
          options={{
            title: "Entreno",
            tabBarIcon: ({ color, size }) => (
              <Dumbbell size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="find-trainer"
          options={{
            title: "Coach",
            tabBarIcon: ({ color, size }) => (
              <Users size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="ai"
          options={{
            title: "IA",
            tabBarIcon: ({ color, size }) => (
              <Sparkles size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen name="profile" options={{ href: null }} />
        <Tabs.Screen
          name="settings"
          options={{ href: null, tabBarStyle: { display: "none" } }}
        />
        <Tabs.Screen name="exercise/[id]" options={{ href: null }} />
        <Tabs.Screen name="routine-studio" options={{ href: null }} />
        <Tabs.Screen name="ai-architect" options={{ href: null }} />
        <Tabs.Screen name="routine/[id]" options={{ href: null }} />
        <Tabs.Screen name="public-routines" options={{ href: null }} />
        <Tabs.Screen
          name="public-routine/[id]"
          options={{ href: null, tabBarStyle: { display: "none" } }}
        />
        <Tabs.Screen name="progress" options={{ href: null }} />
        <Tabs.Screen name="ai-coach-setup" options={{ href: null }} />
        <Tabs.Screen name="trainer/[id]" options={{ href: null }} />
        <Tabs.Screen
          name="chat/[userId]"
          options={{ href: null, tabBarStyle: { display: "none" } }}
        />
        <Tabs.Screen
          name="workout-session"
          options={{ href: null, tabBarStyle: { display: "none" } }}
        />
      </Tabs>
      <FloatingProfileButton visibleOn={PROFILE_BUTTON_ROUTES} />
    </View>
  );
}
