import { jsonResponse, mockFetch } from "@test/mocks/http";
import { renderWithProviders, screen, userEvent, waitFor } from "@test/render";

import { ApiStatusScreen } from "../components/api-status-screen";

const fetchMock = mockFetch();

function timeoutError() {
  const error = new Error("aborted");
  error.name = "AbortError";
  return error;
}

describe("ApiStatusScreen", () => {
  it("shows the checking message while the health check is pending", async () => {
    fetchMock.mockReturnValueOnce(new Promise(() => {}));

    await renderWithProviders(<ApiStatusScreen />);

    expect(screen.getByText("Verificando API...")).toBeOnTheScreen();
  });

  it("shows that the API is online when the health check succeeds", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ status: "ok" }));

    await renderWithProviders(<ApiStatusScreen />);

    await waitFor(() =>
      expect(screen.getByText("API online")).toBeOnTheScreen(),
    );
  });

  it.each([
    [
      "the API answers with an error",
      () => fetchMock.mockResolvedValueOnce(jsonResponse({}, { status: 503 })),
    ],
    [
      "the API cannot be reached",
      () =>
        fetchMock.mockRejectedValueOnce(
          new TypeError("Network request failed"),
        ),
    ],
    [
      "the health check times out",
      () => fetchMock.mockRejectedValueOnce(timeoutError()),
    ],
    [
      "the API returns an unexpected payload",
      () => fetchMock.mockResolvedValueOnce(jsonResponse({ status: "down" })),
    ],
  ])("shows that the API is offline when %s", async (_case, arrange) => {
    arrange();

    await renderWithProviders(<ApiStatusScreen />);

    await waitFor(() =>
      expect(screen.getByText("API fora do ar")).toBeOnTheScreen(),
    );
    expect(screen.getByTestId("api-status-retry")).toBeOnTheScreen();
  });

  it("checks the API again when the user retries", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Network request failed"));
    await renderWithProviders(<ApiStatusScreen />);
    await waitFor(() =>
      expect(screen.getByTestId("api-status-retry")).toBeOnTheScreen(),
    );

    fetchMock.mockResolvedValueOnce(jsonResponse({ status: "ok" }));
    await userEvent.press(screen.getByTestId("api-status-retry"));

    await waitFor(() =>
      expect(screen.getByText("API online")).toBeOnTheScreen(),
    );
  });
});
