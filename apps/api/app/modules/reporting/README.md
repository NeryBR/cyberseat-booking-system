# Reporting and audit

Nurali owns this module. Implement assigned-club indicators, explicit report definitions and audit retrieval here. Persisted audit changes for successful mutations participate in the business transaction.

Define the reporting period, club zone, included statuses and available-station-minute denominator. Exclude cancelled bookings from occupied intervals and clip intervals to the selected period. Scheduled utilisation measures occupied station-minutes. The [administrative specification](../../../../../docs/requirements/administrative-requirements.md) defines the period, effective capacity, snapshot cutoff, formula version and zero-capacity result. Compare indicators with hand-calculated synthetic fixtures and use a defined snapshot for multi-query reports.

Traceability covers SC-12, BR-15 and NFR-10. Reporting reads must not change reservation status.
