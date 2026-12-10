## MODIFIED Requirements

### Requirement: Configurable API address

The app MUST send API requests to the address defined in `EXPO_PUBLIC_API_URL`.

#### Scenario: API address comes from the environment

- **WHEN** `EXPO_PUBLIC_API_URL` points to an address and the app makes an authentication request
- **THEN** the request is sent to that address with the corresponding portal API path

## ADDED Requirements

### Requirement: Production API configuration is secure and explicit

The app SHALL require `EXPO_PUBLIC_API_URL` in production and SHALL accept only a valid HTTPS URL. In development, an unset value SHALL retain the local portal API fallback.

#### Scenario: Production API URL is missing

- **WHEN** the app is configured for production without `EXPO_PUBLIC_API_URL`
- **THEN** environment loading fails with a missing-variable error

#### Scenario: Production API URL uses HTTP

- **WHEN** the app is configured for production with an HTTP API URL
- **THEN** environment loading fails because the URL is not HTTPS

#### Scenario: Production API URL is invalid

- **WHEN** the app is configured for production with a malformed API URL
- **THEN** environment loading fails because the URL is invalid

#### Scenario: Production API URL uses HTTPS

- **WHEN** the app is configured for production with a valid HTTPS API URL
- **THEN** environment loading exposes that URL as the API base address

#### Scenario: Development API URL is unset

- **WHEN** the app is configured for development without `EXPO_PUBLIC_API_URL`
- **THEN** environment loading uses the local portal API fallback

## REMOVED Requirements

### Requirement: API status on the first screen

**Reason**: The authentication flow is the app's entry point.
**Migration**: Use the authentication flow defined by `auth`. Portal API
reachability can still be checked directly with `GET /health/live` during
local setup. The app keeps the existing configurable API address and
public-configuration security requirements.
