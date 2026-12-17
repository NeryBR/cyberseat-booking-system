# Reservations and availability

Alibi owns this module. Implement availability, authenticated reservation creation, own history, pre-start cancellation and durable operation replay here.

Preserve the domain rules in [ECR-7](../../../../../docs/requirements/booking-and-nfr.md): finite half-open intervals, club minimum duration, authoritative server revalidation, no concurrent overlap, maintenance/schedule coordination and retained cancelled history. After a lost response the client must reconcile the original operation before starting another. Displaying a past end time never changes the stored status or proves attendance.

Use the [coordinator](../../db/README.md) for the shared transaction protocol. Administrative operations that affect reservations must use the same protocol. Do not replace actual PostgreSQL race checks with an in-memory test that cannot exercise its constraints.

Traceability covers SC-02 through SC-05, BR-01 through BR-16, ECR-12 and ECR-22. Implementation is not included yet.
