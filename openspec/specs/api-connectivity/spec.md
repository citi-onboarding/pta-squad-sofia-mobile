# api-connectivity Specification

## Purpose

Lets the mobile app reach the portal API at a configurable address. Developers
can check the portal API's health endpoint directly during local setup.

## Requirements

### Requirement: API status on the first screen

The first screen SHALL show whether the portal API is reachable. The behavior
is the same on Android, iOS, and web.

#### Scenario: API status is being checked

- **WHEN** the API health check has not finished yet
- **THEN** the screen shows "Verificando API..."

#### Scenario: API is online

- **WHEN** the API health endpoint responds with `{"status":"ok"}`
- **THEN** the screen shows "API online"

#### Scenario: API is offline

- **WHEN** the API health endpoint answers with an error, cannot be reached, times out, or returns an unexpected payload
- **THEN** the screen shows "API fora do ar" and a "Tentar novamente" action

#### Scenario: User checks again

- **WHEN** the API is shown as offline and the user activates "Tentar novamente"
- **THEN** the app checks the API health again and shows the new result

### Requirement: Configurable API address

The app MUST send API requests to the address defined in `EXPO_PUBLIC_API_URL`.

#### Scenario: API address comes from the environment

- **WHEN** `EXPO_PUBLIC_API_URL` points to an address
- **THEN** the health request is sent to that address followed by `/health/live`

### Requirement: No secrets in public configuration

The app MUST NOT expose the ERP key in `.env.example`, `app.json`, or the
source.

#### Scenario: Public configuration is inspected

- **WHEN** `.env.example` and `app.json` are read
- **THEN** they contain only public, fictitious values and no ERP key
