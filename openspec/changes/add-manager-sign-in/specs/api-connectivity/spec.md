## MODIFIED Requirements

### Requirement: Configurable API address

The app MUST send API requests to the address defined in `EXPO_PUBLIC_API_URL`.

#### Scenario: API address comes from the environment

- **WHEN** `EXPO_PUBLIC_API_URL` points to an address and the app makes an authentication request
- **THEN** the request is sent to that address with the corresponding portal API path

## REMOVED Requirements

### Requirement: API status on the first screen

**Reason**: The authentication flow is the app's entry point.
**Migration**: Use the authentication flow defined by `auth`. Portal API
reachability can still be checked directly with `GET /health/live` during
local setup. The app keeps the existing configurable API address and
public-configuration security requirements.
