import type { ReactElement } from "react";

import { SignInArtwork, SignInFooter } from "../drawing/sign-in-artwork";

jest.mock("react-native", () => {
  const native = jest.requireActual("react-native");
  return Object.defineProperties(
    {},
    {
      ...Object.getOwnPropertyDescriptors(native),
      Platform: { enumerable: true, value: { ...native.Platform, OS: "web" } },
      unstable_createElement: {
        enumerable: true,
        value: jest.requireActual("react-native-web").unstable_createElement,
      },
    },
  );
});
jest.mock("react-native-svg", () =>
  jest.requireActual("react-native-svg/lib/commonjs/elements.web.js"),
);

const { renderToStaticMarkup } = jest.requireActual<{
  renderToStaticMarkup(element: ReactElement): string;
}>("react-dom/server");

it("keeps decorative sign-in SVGs hidden without forwarding accessible to the DOM", () => {
  const error = jest.spyOn(console, "error");
  try {
    const html = renderToStaticMarkup(
      <>
        <SignInArtwork />
        <SignInFooter />
      </>,
    );
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(2);
    const invalidAttributes = error.mock.calls
      .map((args) => args.map(String).join(" "))
      .filter(
        (message) =>
          message.includes("non-boolean attribute") &&
          message.includes("accessible"),
      );
    expect(invalidAttributes).toEqual([]);
  } finally {
    error.mockRestore();
  }
});
