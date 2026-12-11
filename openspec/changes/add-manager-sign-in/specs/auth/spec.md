## Purpose

Allows the DistriLux sales manager to use her portal credentials on the app and
retain a revocable session across supported platforms.

## ADDED Requirements

### Requirement: DistriLux visual foundation

The app SHALL use the approved mobile color palette, radii, and typefaces.
Manrope 800 is the display typeface. Inter is used for text and numeric
figures.

#### Scenario: DistriLux theme is available

- **WHEN** the mobile visual theme is used
- **THEN** navy `#11243B`, orange `#F5A623`, background `#F5F7FA`, and field border `#8494A8` are available for their roles
- **AND** the shape scale uses radii of 6, 12, 16, 18, 28, and 999 for the pill shape
- **AND** the mobile display is 36 and the figure is 44, with tabular digits for figures

#### Scenario: Local fonts are made available at startup

- **WHEN** the app starts and loads its local fonts
- **THEN** Manrope 800 and Inter regular and semibold are available before the ordinary content is shown

### Requirement: Shared mobile presentation

Interactive controls SHALL expose an accessible name and the appropriate
role, and provide a touch target of at least 44 by 44. The controls and
feedback below SHALL follow the approved DistriLux theme.

#### Scenario: Primary and secondary actions are shown

- **WHEN** primary and secondary actions are available
- **THEN** each has the approved accent or fill treatment respectively and a labeled button target of at least 44 by 44

#### Scenario: An action is busy or disabled

- **WHEN** an action is loading or disabled
- **THEN** it cannot be triggered
- **AND** during loading it keeps its accessible name and exposes its busy state

#### Scenario: A text field reports invalid input

- **WHEN** a labeled text field has an error
- **THEN** the error is visible and associated with the field for assistive technology
- **AND** the normal field uses the approved border and its input target is at least 44 by 44

#### Scenario: A notice conveys status or failure

- **WHEN** the app displays status feedback or a failure notice
- **THEN** it presents the readable message with status or alert semantics respectively

#### Scenario: An empty state can offer an action

- **WHEN** an empty result is presented with or without a recovery action
- **THEN** the message is visible and any supplied action is a labeled button with a target of at least 44 by 44

#### Scenario: Risk is conveyed as text and color

- **WHEN** a high or medium risk status is displayed
- **THEN** the status is readable as text and uses its approved status tone

#### Scenario: A numeric figure is displayed

- **WHEN** a figure is shown with its label and supporting text
- **THEN** the label, value and supporting text are readable and the value uses the approved figure style with tabular digits

### Requirement: Manager sign-in and access

The app SHALL offer static sign-in with the portal credentials and SHALL grant
authenticated access only to a user verified as `SALES_MANAGER`.

#### Scenario: Sign-in is shown with no saved session

- **WHEN** the app reaches sign-in without a saved session after any S3-X1 opening
- **THEN** it displays the stationary mobile sign-in composition with neither credential field focused
- **AND** it sends no startup API health request and leaves the keyboard closed until a field is selected

#### Scenario: Stationary sign-in matches the recorded landing frame

- **WHEN** the stationary form is displayed within the phone or desktop app frame
- **THEN** the proportional white logo renders at approximately 125 × 26 inside the navy artwork band, fully visible and independent of the orbital drawing
- **AND** the band occupies about 31% of the frame, with a single-line Manrope title at approximately 28 px that fits the available width, light panel, vertical rule, Inter fields, orange Entrar no portal button with bolt and barred footer below
- **AND** the work email and password fields remain accessible, Mostrar toggles masking without changing the value, and smaller viewports can scroll vertically

#### Scenario: Sign-in is pending

- **WHEN** a portal sign-in request is in progress
- **THEN** the app shows that the request is pending and prevents duplicate submission

#### Scenario: Manager signs in

- **WHEN** the portal accepts the submitted credentials and identifies the user as `SALES_MANAGER`
- **THEN** the app opens `Início` and gives access to the two manager tabs

#### Scenario: A non-manager signs in or renews a saved session

- **WHEN** the portal identifies the user as `SELLER`, `FINANCE`, or `ADMIN` during sign-in or session restoration
- **THEN** the app shows "O app é só da gerência. Use o portal no computador." with a `Sair` action
- **AND** it requests revocation of the issued session, retains no session data, and denies access to both tabs
- **AND** activating `Sair` returns to sign-in

#### Scenario: A signed-out user opens a private destination

- **WHEN** a user without a manager session opens a direct link to `Início` or `Clientes em risco`
- **THEN** the app takes the user to sign-in without displaying private content

#### Scenario: Manager switches between the two tabs

- **WHEN** a verified manager selects `Início` or `Clientes em risco`
- **THEN** the selected tab shows its empty state and the navigation offers only those two tabs

#### Scenario: Entry and navigation are accessible

- **WHEN** a user interacts with sign-in, the access-denial action, the tabs, or the sign-out confirmation
- **THEN** each interactive control has an accessible role and label and a target of at least 44 by 44
- **AND** feedback for a pending or failed request is discernible by assistive technology

### Requirement: Credential refusal feedback

The app SHALL distinguish a generic credential refusal from a local estimate
that repeated sign-in attempts may be temporarily blocked. The API remains the
authority on whether a sign-in attempt succeeds.

#### Scenario: Sign-in credentials are refused

- **WHEN** the login endpoint first returns `401` for an address
- **THEN** the app shows "E-mail ou senha incorretos" without identifying a field or revealing whether the account exists

#### Scenario: An address receives five consecutive refusals

- **WHEN** five consecutive login refusals for the same email after trimming and lowercasing return `401`
- **THEN** the app shows the portal message "Muitas tentativas. Aguarde 15 minutos e tente de novo." as an estimated wait from the fifth refusal
- **AND** a new submission can still reach the API

#### Scenario: The estimated waiting period elapses

- **WHEN** 15 minutes have elapsed since an email's fifth refusal
- **THEN** the app clears the local warning for that email and counts a later refusal as a new first refusal

#### Scenario: Refusals and temporary failures are distinguished

- **WHEN** one address has four login refusals and the next submission encounters a timeout, a connection failure, or a `5xx` response
- **THEN** the app shows temporary failure feedback and does not record another refusal
- **AND** a rejection for a different normalized email does not increase the first address's count

#### Scenario: Sign-in is attempted while offline

- **WHEN** a signed-out user submits credentials and the app cannot reach the portal API
- **THEN** the app shows "Sem conexão. Confira a internet e tente de novo." and leaves the user signed out

#### Scenario: A sign-in succeeds after earlier refusals

- **WHEN** the API accepts the credentials for an address with local refusals
- **THEN** the app clears the local estimate for that address and follows the role returned by the API

#### Scenario: The app is restarted after refusals

- **WHEN** the app starts a new process after previous sign-in refusals
- **THEN** those refusals no longer affect the feedback shown for that email

### Requirement: Session data and restoration

The app SHALL persist only the manager's refresh token, replace it on rotation,
and keep the access token in memory. Restoring authenticated access SHALL
require server verification of the manager role.

#### Scenario: A manager session is stored on Android or iOS

- **WHEN** a manager establishes a session on Android or iOS
- **THEN** the refresh token is the sole persisted session value and is held in SecureStore
- **AND** access tokens, passwords, and user metadata are absent from persistent storage

#### Scenario: A manager session is stored on web

- **WHEN** a manager establishes a session on web
- **THEN** a single localStorage key holds the refresh token as the sole persisted session value
- **AND** access tokens, passwords, and user metadata are absent from persistent storage

#### Scenario: A saved manager session is accepted

- **WHEN** the app opens with a saved refresh token, renewal succeeds, and the portal confirms the current user as `SALES_MANAGER`
- **THEN** the app replaces the saved token with the rotated refresh token and opens `Início` without showing sign-in

#### Scenario: Restoration is pending

- **WHEN** the app launches and has yet to resolve a saved session
- **THEN** it shows a pending state without displaying the sign-in form
- **AND** once local startup is ready, it leaves the static splash even if session verification is still pending

#### Scenario: The API refuses renewal at startup

- **WHEN** the app opens with a saved session and the refresh response is `401`
- **THEN** it clears the saved session and shows sign-in with "Sua sessão expirou. Entre de novo."

#### Scenario: The native app opens offline with a saved session

- **WHEN** the Android or iOS app opens without network access and has a saved manager refresh token
- **THEN** it preserves the token and shows the empty `Início` with an indication of unavailable connectivity
- **AND** authenticated API access awaits server verification

#### Scenario: A temporary restoration failure preserves a saved session

- **WHEN** renewal at startup encounters a timeout, connectivity failure, or `5xx` response while a saved session exists
- **THEN** the app leaves the splash and presents temporary failure feedback with a `Tentar novamente` action
- **AND** it keeps the saved session and does not present it as expired

#### Scenario: The user retries restoration

- **WHEN** the user activates `Tentar novamente` after a temporary restoration failure
- **THEN** the app attempts restoration once with the latest saved refresh token and shows that the attempt is pending
- **AND** duplicate activation does not send another request while the attempt is in progress
- **AND** a temporary failure offers the action again and a successful verification of a manager opens `Início`

#### Scenario: Current-user verification fails temporarily after rotation

- **WHEN** renewal returns a manager and a rotated token but current-user verification then times out, cannot connect, or returns a `5xx` response
- **THEN** the app keeps the rotated refresh token, offers `Tentar novamente`, and waits for role verification before providing authenticated access

### Requirement: On-demand session renewal

The app SHALL renew on demand, share one renewal for concurrent access token
refusals, and retry each affected request at most once. A temporary renewal
failure SHALL preserve the saved session. A `401` from renewal SHALL end it.

#### Scenario: An authenticated request is refused

- **WHEN** a protected portal request receives `401` and renewal succeeds for a manager
- **THEN** the app replaces the saved refresh token and repeats the affected request once using the new access token

#### Scenario: Protected requests are refused concurrently

- **WHEN** two protected requests for the same active session receive `401` at the same time
- **THEN** the app sends one renewal and repeats each affected request at most once

#### Scenario: A protected request is refused again after renewal

- **WHEN** a retried protected request still receives `401` after a successful renewal
- **THEN** the app returns the request failure without starting another renewal for that request

#### Scenario: Renewal fails temporarily during use

- **WHEN** a renewal for a protected request encounters a timeout, connectivity failure, or `5xx` response
- **THEN** the request reports a temporary failure and the app keeps the saved refresh token for a later attempt

#### Scenario: Renewal during use is refused

- **WHEN** the refresh endpoint returns `401` during use
- **THEN** the app removes the saved session, stops presenting the manager tabs, and shows "Sua sessão expirou. Entre de novo."

#### Scenario: An active user loses the manager role during renewal

- **WHEN** a renewal for an active session returns an issued session for a role other than `SALES_MANAGER`
- **THEN** the app clears its in-memory access token and saved refresh token and requests revocation using the newly issued refresh token
- **AND** it stops issuing authenticated requests and does not replay the affected requests
- **AND** it shows "O app é só da gerência. Use o portal no computador." even if revocation fails

#### Scenario: No request needs renewal

- **WHEN** the app stays open without a request that needs renewal
- **THEN** it sends no periodic refresh calls

### Requirement: Session privacy

The app MUST send credentials and runtime tokens only to the portal API and
keep them out of logs and public configuration. Under the S3-01 RN-26
constraint, the app MUST NOT persist customer names or risk-list records.
Only aggregate indicators qualify for the data cache in the later delivery.

#### Scenario: Authentication data boundaries are inspected

- **WHEN** sign-in, renewal, session verification, and logout are exercised and their destinations, logs, and public configuration are inspected
- **THEN** credentials and tokens are sent only to the configured portal API and are absent from logs and public configuration

#### Scenario: The base tabs display empty states

- **WHEN** a verified manager opens the two base tabs
- **THEN** they display no indicator or risk-list data, and no customer record is stored

### Requirement: Manager sign-out

For a manager with an active or saved session, the app SHALL ask for
confirmation before signing out. It SHALL clear the local session after
confirmation, even if the API cannot be reached.

#### Scenario: The manager cancels sign-out

- **WHEN** the manager chooses `Sair` and dismisses "Sair do app?" with `Continuar no app`
- **THEN** the app keeps the session and sends no logout request

#### Scenario: The manager confirms sign-out

- **WHEN** the manager confirms "Sair do app?"
- **THEN** the app sends the latest refresh token to the logout endpoint, removes the local session, and returns to sign-in

#### Scenario: A confirmed sign-out cannot reach the portal

- **WHEN** the manager confirms "Sair do app?" while the logout request fails
- **THEN** the app still clears the session and returns to sign-in
- **AND** reopening the app offline does not restore access

#### Scenario: Sign-out overlaps a renewal

- **WHEN** the manager confirms sign-out while renewal is in progress
- **THEN** the app clears local tokens and returns to sign-in without waiting for the renewal or logout response
- **AND** it makes a time-bounded revocation attempt with the latest refresh token available to the ending session
- **AND** a delayed renewal or protected-request response cannot write tokens, restore access, change navigation, or replay a request for that session

#### Scenario: Renewal and logout never produce a response

- **WHEN** the manager confirms sign-out and a pending renewal or logout request never responds
- **THEN** the local session remains cleared and sign-in remains available
- **AND** the app finishes remote cleanup within its request deadlines
