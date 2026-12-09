import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { Text } from "react-native";

import { TEST_METRICS, render, screen, waitFor } from "@test/render";

import { AppProviders } from "../app-providers";

jest.mock("expo-font", () => ({
  useFonts: jest.fn().mockReturnValue([true, null]),
}));

/**
 * This test is shallow on purpose: it does not verify product behaviour, it
 * verifies that the provider tree mounts. That is what catches a broken or
 * missing provider before the whole app boots to a black screen.
 *
 * It uses the plain `render` rather than `renderWithProviders` because
 * `AppProviders` itself is the subject under test.
 */

function mount() {
  return render(
    <AppProviders initialMetrics={TEST_METRICS}>
      <Text>content</Text>
    </AppProviders>,
  );
}

describe("AppProviders", () => {
  it("renders the children once the fonts have loaded", async () => {
    await mount();

    await waitFor(() => expect(screen.getByText("content")).toBeOnTheScreen());
  });

  it("loads local DistriLux fonts before releasing startup", async () => {
    jest.mocked(useFonts).mockReturnValueOnce([false, null]);

    await mount();

    expect(screen.queryByText("content")).toBeNull();
    expect(SplashScreen.hideAsync).not.toHaveBeenCalled();
    expect(useFonts).toHaveBeenCalledWith(
      expect.objectContaining({
        Manrope_800ExtraBold: expect.anything(),
        Inter_400Regular: expect.anything(),
        Inter_600SemiBold: expect.anything(),
      }),
    );
  });

  it("paints the native background with the DistriLux background token", async () => {
    await mount();

    await waitFor(() =>
      expect(SystemUI.setBackgroundColorAsync).toHaveBeenCalledWith("#F5F7FA"),
    );
  });

  it("hides the splash screen once the fonts have loaded", async () => {
    await mount();

    await waitFor(() => expect(SplashScreen.hideAsync).toHaveBeenCalled());
  });
});
