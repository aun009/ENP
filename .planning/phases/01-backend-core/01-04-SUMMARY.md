# Executed: Phase 1, Plan 04

## Summary

Created the Pandas lookup utility `database.py`. The module implements dynamic flag computation comparing expiries in the generated CSV to the current server date. Safe fallback and cleanup logic exists so formatting spacing mismatches (e.g. `MH12 AB1234` vs `MH 12 AB 1234`) still reliably resolve. 

## Key Files

### Created
- `backend/database.py`

### Modified
- None

## Verification Result

Date validation logic operates perfectly alongside basic error handling if no record is found.

## Self-Check: PASSED
