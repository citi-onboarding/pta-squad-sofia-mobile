## Purpose

Gives the DistriLux sales manager the weekly commercial numbers on a phone,
including the last saved numbers when the connection is unavailable.

## ADDED Requirements

### Requirement: Weekly indicators

The app SHALL show the indicators returned by the portal: week sales with the
change over the previous week, customers overdue, customers at risk, the week
period and the time of the last data synchronization. Instants MUST be shown
in the `America/Recife` time zone and week dates MUST keep their calendar day.

#### Scenario: Indicators are shown

- **WHEN** the portal returns sales of 18452300 cents, previous sales of 16210000 cents, 7 customers overdue, 12 at risk, a week from 2026-12-01 to 2026-12-07 and a synchronization at 2026-12-06T14:02:00.000Z
- **THEN** the app shows "R$ 184.523,00", "▲ 13,8%", 7 overdue, 12 at risk, "Semana de 01/12 a 07/12" and "Atualizado em 06/12, 11:02"

#### Scenario: Sales fell

- **WHEN** sales are lower than the previous week
- **THEN** the change is shown with "▼" and one decimal place

#### Scenario: Sales did not change

- **WHEN** sales equal a previous week above zero
- **THEN** the change is shown as "0,0%" without an arrow

#### Scenario: The previous week had no sales

- **WHEN** the previous sales are 0
- **THEN** the change is shown as "—"

#### Scenario: Data was never synchronized

- **WHEN** the synchronization time is null
- **THEN** the app shows "Atualizado em —"

#### Scenario: Risk was never calculated

- **WHEN** the risk calculation time is null
- **THEN** the at-risk figure shows "Risco ainda não calculado" without a number

#### Scenario: The at-risk figure opens the list

- **WHEN** the manager activates the at-risk figure
- **THEN** the customers at risk are opened
- **AND** the figure is a labeled button with a target of at least 44 by 44

### Requirement: Loading and failure states

The app SHALL distinguish waiting for the first response, a failed request and
available indicators. It MUST NOT show a response that does not match the
agreed shape.

#### Scenario: The first response is pending

- **WHEN** the manager opens the home view online and no response has arrived
- **THEN** a loading placeholder announced to assistive technology is shown

#### Scenario: The request fails with nothing saved

- **WHEN** the portal answers with an error or with an unexpected payload and no indicators are saved
- **THEN** an error with a "Tentar de novo" action is shown
- **AND** activating it requests the indicators again

#### Scenario: The request fails with saved indicators

- **WHEN** the portal answers with an error while the device is online and indicators are saved
- **THEN** the saved indicators are shown with a notice that they could not be updated

### Requirement: Pull to refresh

The app SHALL request the indicators from the portal again when the manager
pulls the home view, and SHALL replace the saved indicators with the new
response.

#### Scenario: The manager pulls to refresh

- **WHEN** the manager pulls the home view while online
- **THEN** the indicators are requested again
- **AND** the new numbers are shown and saved with the new saved time

### Requirement: Aggregate-only storage

The app SHALL save only the aggregate indicators of the last successful
response and the time it was saved.

#### Scenario: A response is saved

- **WHEN** a valid response is received
- **THEN** the device holds only the aggregate indicator fields and the saved time
- **AND** no token, user data or customer data is among them

#### Scenario: Saved data is unreadable

- **WHEN** the saved data is corrupted or does not match the agreed shape
- **THEN** it is removed and treated as absent

### Requirement: Offline with the app already open

On Android, iOS and web, an app that is already open SHALL show the saved
indicators while the portal cannot be reached, with the time they were saved.

#### Scenario: The connection drops with saved indicators

- **WHEN** the connection is lost and indicators were saved on 19/11 at 14:02
- **THEN** a navy notice "Sem conexão · mostrando dados de 19/11, 14:02" is shown with the saved numbers

#### Scenario: The connection is lost with nothing saved

- **WHEN** the portal cannot be reached and no indicators are saved
- **THEN** the app shows "Sem conexão e sem dados salvos neste aparelho."

#### Scenario: Pull to refresh while offline

- **WHEN** the manager pulls the home view without a connection
- **THEN** the offline notice and the saved numbers remain
- **AND** the saved data is unchanged

#### Scenario: The connection returns

- **WHEN** the connection returns while the offline notice is shown
- **THEN** the indicators are requested once and the notice is removed on success

### Requirement: Offline start of the native app

On Android and iOS, starting the app without a connection and with a saved
manager session SHALL show the saved indicators.

#### Scenario: Native start offline with saved indicators

- **WHEN** the Android or iOS app starts without a connection, with a saved session and saved indicators
- **THEN** the home view shows the offline notice with the saved time and numbers

#### Scenario: Native start offline with nothing saved

- **WHEN** the Android or iOS app starts without a connection, with a saved session and no saved indicators
- **THEN** the app shows "Sem conexão e sem dados salvos neste aparelho."

### Requirement: No offline start on web

The web app MUST NOT register a service worker. Starting or reloading it
without a connection is unsupported, and offline behavior applies only to a
web app that is already open.

#### Scenario: The web app is published

- **WHEN** the web export is inspected
- **THEN** it registers no service worker

### Requirement: Sample data in development only

The app SHALL use sample indicators only in a development build with the
sample option enabled, and SHALL identify them. Sample data MUST NOT be saved
or shown by a production build.

#### Scenario: Sample data is enabled in development

- **WHEN** a development build runs with the sample option enabled
- **THEN** the sample numbers are shown with the notice "Dados de exemplo"
- **AND** nothing is saved on the device

#### Scenario: A production build has the option set

- **WHEN** a production build runs with the sample option set
- **THEN** the indicators are requested from the portal and no sample number is shown

### Requirement: Portal as the only source

Indicator requests MUST go to the configured portal address and never to the
ERP.

#### Scenario: Indicators are requested

- **WHEN** the app requests the indicators
- **THEN** the request goes to the configured portal address with the manager's authorization

### Requirement: Installable web app

The web export SHALL be installable on Android and iPhone, using one HTTPS
address, and SHALL include no third-party script.

#### Scenario: Install information is provided

- **WHEN** the web export is inspected
- **THEN** it declares a name, a short name, the theme color, standalone display and icons of 192 and 512 pixels
- **AND** it declares the iPhone home screen icon and standalone capability

#### Scenario: A destination is reloaded

- **WHEN** a destination of the published app is reloaded online
- **THEN** the app opens instead of a not-found page

### Requirement: Manager tab appearance

The two tabs SHALL use a white bar with a subtle top divider and centered
icons above their labels. The active tab SHALL show a navy label and an
orange icon. The inactive tab SHALL use the muted tone.

#### Scenario: A tab is active

- **WHEN** the manager is on one of the two tabs
- **THEN** its label is navy and its icon orange on the white bar
- **AND** each tab keeps its accessible name and a target of at least 44 by 44
- **AND** the labels remain fully visible within the app frame

### Requirement: Manager app visual presentation

The manager app SHALL use the approved mobile design and the shared DistriLux
theme across sign-in, weekly indicators, and customers at risk.

#### Scenario: The manager opens either tab

- **WHEN** a manager opens the weekly indicators or risk list
- **THEN** a safe-area-aware navy header shows a small, uncropped white DistriLux logo, a partially clipped decorative orange circle and a white circular account avatar with a target of at least 44 by 44
- **AND** the same header contains the white heading "Esta semana" for weekly indicators or "Clientes em risco" for the list
- **AND** the weekly indicators header greets the manager by first name when it is available
- **AND** the scrollable body uses the light gray background

#### Scenario: The manager opens the account menu

- **WHEN** the manager activates Conta
- **THEN** the account menu offers Sair without showing the sign-out confirmation
- **AND** only selecting Sair opens the existing sign-out confirmation

#### Scenario: The manager scrolls either tab

- **WHEN** the content is taller than the viewport
- **THEN** the header scrolls with the content and the two-tab bottom navigation remains fixed and accessible

#### Scenario: The manager reviews the customer counts

- **WHEN** weekly indicators are available
- **THEN** overdue and at-risk customers appear side by side
- **AND** the at-risk card opens the risk list and the overdue card remains informational

#### Scenario: The manager requests a manual update

- **WHEN** the manager activates the accessible refresh action or pulls to refresh
- **THEN** a successful online query briefly announces “Números atualizados às HH:mm” using the query completion time
- **AND** a failed query does not announce success
- **AND** ERP synchronization time and offline cache time retain their existing meanings

#### Scenario: Weekly indicators are displayed

- **WHEN** weekly indicators are available
- **THEN** white rounded cards emphasize weekly sales and show overdue and at-risk counts with uppercase labels, tabular values and muted descriptions
- **AND** the sales card groups the week, monetary value and comparison with the previous week
- **AND** the body shows the last synchronization before the cards, separately from any offline cache timestamp
- **AND** the at-risk card is visually identifiable as a link to the list

#### Scenario: The web viewport changes size

- **WHEN** the web app is displayed in a desktop viewport
- **THEN** it is centered in a rounded navy frame about 410 to 430 pixels wide within the viewport height
- **AND** a narrow web viewport uses the full screen without the frame or horizontal overflow
- **AND** native platforms retain full-screen presentation

#### Scenario: Sign-in artwork is rendered on web

- **WHEN** the app renders the preserved decorative sign-in artwork
- **THEN** it is hidden from assistive technology and does not emit invalid DOM attributes
