import { fireEvent, renderWithProviders, screen } from "@test/render";

import tokens from "@/styles/tokens";

import {
  Banner,
  Button,
  EmptyState,
  FigureCard,
  StatusBadge,
  TextField,
} from "..";

const touchTarget = { minHeight: 44, minWidth: 44 };

describe("Shared mobile presentation", () => {
  it.each([
    ["primary", "bg-accent"],
    ["secondary", "bg-fill"],
  ] as const)(
    "renders the %s button with its approved tone and touch target",
    async (variant, tone) => {
      await renderWithProviders(<Button label="Continue" variant={variant} />);

      const button = screen.getByRole("button", { name: "Continue" });
      expect(button).toHaveProp("className", expect.stringContaining(tone));
      expect(button).toHaveStyle(touchTarget);
    },
  );

  it("keeps a loading button named and prevents activation while busy or disabled", async () => {
    const onPress = jest.fn();
    await renderWithProviders(
      <>
        <Button label="Continue" loading onPress={onPress} />
        <Button label="Submit" disabled onPress={onPress} />
      </>,
    );

    const busy = screen.getByRole("button", { name: "Continue" });
    const disabled = screen.getByRole("button", { name: "Submit" });
    expect(busy).toBeBusy();
    expect(busy).toBeDisabled();
    expect(disabled).toBeDisabled();
    fireEvent.press(busy);
    fireEvent.press(disabled);
    expect(onPress).not.toHaveBeenCalled();
  });

  it("labels text inputs, gives them a touch target, and exposes validation feedback", async () => {
    expect(TextField).toEqual(expect.any(Function));
    const error = "Enter a valid email.";
    await renderWithProviders(
      <>
        <TextField label="Email" />
        <TextField label="Work email" error={error} />
      </>,
    );

    const field = screen.getByLabelText("Email");
    expect(field).toHaveProp(
      "className",
      expect.stringContaining("border-field-border"),
    );
    expect(field).toHaveStyle(touchTarget);
    expect(screen.getByText(error)).toBeOnTheScreen();
    expect(screen.getByLabelText("Work email")).toHaveAccessibleName(
      "Work email",
    );
    expect(screen.getByLabelText("Work email")).toHaveProp(
      "accessibilityHint",
      error,
    );
  });

  it("exposes notices as status or alert feedback", async () => {
    expect(Banner).toEqual(expect.any(Function));
    await renderWithProviders(
      <>
        <Banner message="Connection restored" tone="status" />
        <Banner message="The request failed" tone="error" />
      </>,
    );

    expect(
      screen.getByRole("status", { name: "Connection restored" }),
    ).toBeOnTheScreen();
    expect(
      screen.getByRole("alert", { name: "The request failed" }),
    ).toBeOnTheScreen();
  });

  it("shows an empty-state message and gives an optional recovery action an accessible target", async () => {
    expect(EmptyState).toEqual(expect.any(Function));
    const onPress = jest.fn();
    const view = await renderWithProviders(
      <EmptyState title="No results" message="Try a different search." />,
    );
    expect(screen.getByText("No results")).toBeOnTheScreen();
    expect(screen.getByText("Try a different search.")).toBeOnTheScreen();
    expect(screen.queryByRole("button")).toBeNull();

    await view.rerender(
      <EmptyState
        title="No results"
        message="Try a different search."
        action={{ label: "Clear filters", onPress }}
      />,
    );
    const button = screen.getByRole("button", { name: "Clear filters" });
    expect(button).toHaveStyle(touchTarget);
    fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("shows high and medium status as readable text with the matching token", async () => {
    expect(StatusBadge).toEqual(expect.any(Function));
    await renderWithProviders(
      <>
        <StatusBadge label="Alto" tone="error" />
        <StatusBadge label="Médio" tone="attention" />
      </>,
    );
    expect(screen.getByText("Alto")).toHaveProp(
      "className",
      expect.stringContaining("text-status-error-ink"),
    );
    expect(screen.getByText("Médio")).toHaveProp(
      "className",
      expect.stringContaining("text-status-attention-ink"),
    );
  });

  it("shows the figure label, value and description with tabular digits", async () => {
    expect(FigureCard).toEqual(expect.any(Function));
    await renderWithProviders(
      <FigureCard label="Orders" value="120" description="This week" />,
    );

    expect(screen.getByText("Orders")).toBeOnTheScreen();
    expect(screen.getByText("This week")).toBeOnTheScreen();
    expect(screen.getByText("120")).toHaveStyle({
      fontFamily: tokens.typography.figure.fontFamily,
      fontSize: tokens.typography.figure.fontSize,
      fontVariant: ["tabular-nums"],
    });
  });
});
