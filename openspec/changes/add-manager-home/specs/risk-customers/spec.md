## Purpose

Lets the DistriLux sales manager consult, while online, which customers are at
risk of leaving and why, without keeping customer data on the device.

## ADDED Requirements

### Requirement: Customers at risk

The app SHALL list the customers returned by the portal, in the portal order,
with customer name, seller name, risk band and reason, and the date the risk
was calculated in the `America/Recife` time zone. Other returned fields MUST
NOT be shown.

#### Scenario: Customers are listed

- **WHEN** the portal returns two customers calculated at 2026-12-01T09:00:00.000Z
- **THEN** the app shows "Risco calculado em 01/12" and the two customers in the returned order
- **AND** each shows customer, seller, "Alto" or "Médio" as a status, and reason

#### Scenario: The response has additional fields

- **WHEN** a returned customer carries fields such as segment, revenue or last contact
- **THEN** the customer is listed and those fields are not shown

#### Scenario: A customer has no seller name

- **WHEN** the seller name is null
- **THEN** the customer is listed with "Sem vendedor"

#### Scenario: No customer is at risk

- **WHEN** the portal returns a calculation date and no customers
- **THEN** the app shows "Nenhum cliente em risco agora."

#### Scenario: Risk was never calculated

- **WHEN** the calculation date is null
- **THEN** the app shows "Risco ainda não calculado" without a date
- **AND** it does not state that no customer is at risk

### Requirement: Risk customer card appearance

Risk customers SHALL appear in white, rounded cards using the shared theme.

#### Scenario: A risk card is displayed

- **WHEN** a risk customer is displayed
- **THEN** the card aligns the customer name and an Alto or Médio indicator using the theme status colors in its top row
- **AND** the risk reason and the seller name when available appear below the top row without adding fields outside the portal contract
- **AND** the calculation date appears above the cards as "Risco calculado em dd/mm"

### Requirement: Loading and failure states

The app SHALL show when the list is pending and offer a retry when it cannot
be obtained.

#### Scenario: The list is pending

- **WHEN** the manager opens the list online and no response has arrived
- **THEN** a loading placeholder announced to assistive technology is shown

#### Scenario: The request fails

- **WHEN** the portal answers with an error or with an unexpected payload
- **THEN** an error with a "Tentar de novo" action is shown
- **AND** activating it requests the list again

### Requirement: Online only

The list SHALL be requested from the portal each time it is opened and MUST
NOT be consulted without a connection.

#### Scenario: The list is opened offline

- **WHEN** the manager opens the list without a connection
- **THEN** the app shows "Sem conexão. A lista de clientes em risco precisa de internet."

#### Scenario: The connection drops with the list shown

- **WHEN** the connection is lost while customers are listed
- **THEN** the customers are removed and the offline message is shown

#### Scenario: The connection returns

- **WHEN** the connection returns while the offline message is shown
- **THEN** the list is requested again

### Requirement: No customer data on the device

Customer names, seller names and reasons MUST NOT be written to device or
browser storage.

#### Scenario: The list was consulted

- **WHEN** the manager has consulted the customers at risk
- **THEN** no part of the list is present in device or browser storage
