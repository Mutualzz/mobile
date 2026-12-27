import { Stack } from "expo-router";
import { observer } from "mobx-react-lite";

const SpacesLayout = () => {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="(drawer)" options={{ animation: "none" }} />
      <Stack.Screen
        name="thread/[threadId]"
        options={{ animation: "slide_from_right", gestureEnabled: true }}
      />
      <Stack.Screen
        name="browse/[spaceId]"
        options={{ animation: "slide_from_right", gestureEnabled: true }}
      />
      <Stack.Screen
        name="guide/[spaceId]"
        options={{ animation: "slide_from_right", gestureEnabled: true }}
      />
      <Stack.Screen
        name="forum/[forumId]/new"
        options={{ animation: "slide_from_bottom", gestureEnabled: false }}
      />
      <Stack.Screen
        name="[spaceId]/settings"
        options={{ animation: "slide_from_bottom", presentation: "modal" }}
      />
    </Stack>
  );
};

export default observer(SpacesLayout);
