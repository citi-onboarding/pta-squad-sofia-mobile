import { renderWithProviders, screen } from "@test/render";
import { NoticesProvider, NoticeSummary } from "../notices";

it("shows unavailable integration without reporting zero new notices", async () => {
  await renderWithProviders(
    <NoticesProvider online>
      <NoticeSummary onPress={jest.fn()} />
    </NoticesProvider>,
  );
  expect(
    await screen.findByText("Integração de avisos indisponível."),
  ).toBeOnTheScreen();
  expect(screen.queryByText("Sem avisos novos")).toBeNull();
  expect(screen.queryByText("0")).toBeNull();
});
