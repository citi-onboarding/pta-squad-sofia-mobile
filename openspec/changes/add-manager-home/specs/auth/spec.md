## ADDED Requirements

### Requirement: Saved indicators end with the session

The app SHALL remove the saved indicators when the manager signs out, online
or offline. The remote revocation, the removal of the refresh token and the
removal of the saved indicators MUST each be attempted even if another fails.

#### Scenario: The manager signs out

- **WHEN** the manager confirms `Sair`, with or without a connection
- **THEN** no saved indicators and no refresh token remain on the device

#### Scenario: A removal fails during sign-out

- **WHEN** the refresh token or the saved indicators cannot be read or removed
- **THEN** the other removal and the revocation of a known token are still attempted
- **AND** the app stays signed out

### Requirement: No data saved after the session ends

A response belonging to an ended session MUST NOT save indicators, whatever
ended the session.

#### Scenario: A response arrives after the session ends

- **WHEN** indicators are pending and the session ends by sign-out, expiry or loss of the manager role
- **THEN** the late response is neither shown nor saved

#### Scenario: A save is in progress when the session ends

- **WHEN** indicators are being saved while the session ends
- **THEN** no saved indicators remain afterwards

### Requirement: Removal on expiry, role loss and new sign-in

The app SHALL also remove the saved indicators when the session expires, when
the portal no longer identifies the user as `SALES_MANAGER`, and before a new
sign-in is accepted.

#### Scenario: The session expires

- **WHEN** the portal refuses the session renewal, at startup or during use
- **THEN** the saved indicators are removed

#### Scenario: The manager role is lost

- **WHEN** restoration or renewal identifies the user with another role
- **THEN** the saved indicators are removed

#### Scenario: A new sign-in follows a failed removal

- **WHEN** saved indicators remained from an earlier session and a manager signs in
- **THEN** they are removed before the sign-in is attempted

#### Scenario: Saved indicators cannot be removed at sign-in

- **WHEN** a manager signs in and the saved indicators cannot be removed
- **THEN** the sign-in is blocked with "Não foi possível entrar. Tente novamente."
- **AND** no refresh token is saved and the app stays signed out

### Requirement: Offline access with a saved native session

On Android and iOS, a saved session that cannot be verified for lack of a
connection SHALL allow consulting the saved indicators and signing out. It
MUST NOT authorize requests that need verification.

#### Scenario: A saved session is offline

- **WHEN** the native app starts offline with a saved session
- **THEN** both tabs and `Sair` are available
- **AND** no authenticated request is made

#### Scenario: There is no valid session

- **WHEN** the user is signed out, expired or restricted and there is no connection
- **THEN** no saved indicators and no tabs are available, including through direct links

### Requirement: Verification on reconnection

When the connection returns to an offline session, the app SHALL verify it
once, without leaving the content on screen during the attempt, and MUST NOT
retry periodically.

#### Scenario: Verification succeeds

- **WHEN** the connection returns and renewal confirms the manager
- **THEN** the app continues authenticated and requests current data

#### Scenario: Verification is refused

- **WHEN** the connection returns and renewal is refused
- **THEN** the saved session and indicators are removed and sign-in shows "Sua sessão expirou. Entre de novo."

#### Scenario: Verification fails temporarily

- **WHEN** the connection returns and renewal times out or answers `5xx`
- **THEN** the offline content and the saved session are kept
