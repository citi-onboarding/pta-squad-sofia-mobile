## ADDED Requirements

### Requirement: Manager opening sequence

The app SHALL present the recorded S3-X1 opening once per running app before interactive sign-in, subject to session state and motion preference.

#### Scenario: Signed-out launch with motion

- **WHEN** the manager app opens without a saved session and motion is enabled
- **THEN** the complete white wordmark appears centered on navy with an accessible Pular action and no interactive form or tabs
- **AND** the D and bolt transform into the orange and light bars, the orbital lines expand, and the drawing settles into the header while the panel and fields appear progressively
- **AND** after approximately 2.5 seconds the stationary sign-in screen is interactive and Pular disappears

#### Scenario: Skip or reduce motion

- **WHEN** the person selects Pular during the opening
- **THEN** the app immediately displays the destination appropriate to the current session
- **WHEN** reduced motion is enabled at launch
- **THEN** the destination is available without an animated delay

#### Scenario: Session lifecycle

- **WHEN** a saved session is being restored
- **THEN** verification starts independently of the opening and a valid manager reaches Home immediately after verification
- **AND** expiration, offline access and role restrictions follow the existing session rules
- **WHEN** fields change, a request completes, tabs change or the user signs out in the same app lifetime
- **THEN** the opening does not replay
- **AND** unmounting cancels outstanding animation work
