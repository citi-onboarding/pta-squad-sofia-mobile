## Why

US-017 gives the sales manager one place to consult notices from the Home and the tab bar.

## What Changes

Add a Home summary before sales and a third, functional Notices tab. Both consume one session-scoped presentation state.

## Capabilities

### New Capabilities

- `manager-notices`: online notice presentation and shared counts for the manager.

### Modified Capabilities

The two-tab arrangement in the active S3-01 change becomes a three-tab arrangement when US-017 is enabled.

## Impact

The mobile app will use the existing manager-authorized GET /api/v1/contracts for active contract notices. Financial notices, read tracking and resolution remain pending separate contracts.
