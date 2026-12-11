## ADDED Requirements

### Requirement: Shared manager notices

The app SHALL render the same current-session notice snapshot in the Home summary, fixed tab bar and scrollable Notices screen.

#### Scenario: Navigate from either entry

- **WHEN** a verified manager has a ready snapshot of active contract notices
- **THEN** the summary before weekly sales shows the count, highlighted edge, relevant summary and navigation indicator
- **AND** the bell tab shows the same count and either entry opens Avisos
- **AND** cards show the supplied contract situation, severity, title, customer and details in source order

#### Scenario: No active contract notices

- **WHEN** a ready snapshot has zero active notices
- **THEN** Home shows zero and Sem avisos ativos, the tab hides the badge and the list shows its empty state

#### Scenario: List availability

- **WHEN** the source is loading, failed, empty or offline
- **THEN** the screen distinguishes the four states accessibly and displays private list content only from an available online snapshot

#### Scenario: Session ends

- **WHEN** the manager signs out or another session replaces it
- **THEN** old records and counts are discarded and late results cannot populate the next session

### Requirement: Active contract notices

The standard mobile source SHALL use the verified SALES_MANAGER session to request GET /api/v1/contracts online and validate the response before publishing a snapshot.

#### Scenario: Select active contracts

- **WHEN** a valid list includes NOTICE_DUE, NOTICE_OVERDUE, ON_TRACK, EXPIRED and AUTO_RENEWED
- **THEN** only the first two situations produce cards, using the supplied classification, contract ID and number, customer and calendar dates in source order
- **AND** Home, bell and list share the active count and use active-notice wording without unread markers or resolution actions

#### Scenario: Refresh the snapshot

- **WHEN** the manager requests another consultation
- **THEN** one shared request replaces the snapshot across all three surfaces on success
- **AND** malformed or failed responses produce an error rather than a zero count
- **AND** offline and signed-out sessions do not request or persist contracts

#### Scenario: Select a development preview

- **WHEN** an explicit preview is selected in development
- **THEN** the labelled demonstration stays separate from the standard contracts source
