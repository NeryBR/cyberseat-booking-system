# HTTP boundary

The proposed REST prefix is `/api/v1`. There are no callable endpoints yet. The [operation table](../../../../docs/requirements/booking-and-nfr.md) owns the proposed paths and response semantics.

| Request | Required input or context | Result the client can rely on |
| --- | --- | --- |
| Availability | Club, station filters and offset-aware start and end | Advisory station statuses and club time zone. A search reserves nothing. |
| Reservation creation | Authenticated visitor, operation key, station and offset-aware interval | 201 after commit. A matching replay returns 200 and the original identity. Changed input with the same key conflicts. |
| History and details | Authenticated owner and optional reservation ID | Only that user's records. Missing and foreign details both produce 404. |
| Cancellation | Authenticated actor and reservation ID. Club action also requires an active assignment and reason. | A completed cancellation can be repeated safely. An attempt to cancel a confirmed booking at or after its start conflicts. |
| Reconciliation | Authenticated owner and original creation key | 200 for a durable result, 202 while known to be pending. 404 alone cannot rule out an in-flight commit. |

Validate request shape at this boundary. Resolve the authenticated actor on the server. Use the owning service for resource scope, domain checks and writes. Return a stable machine code, safe message and request correlation ID for failures. A correlation ID traces an attempt. An operation key identifies one logical command across attempts.

After a timeout, clients should keep the pending operation key and display an uncertain state. Reconcile the original request before offering another creation. A known occupancy conflict instead calls for refreshing the station list with the selected interval preserved.

Export OpenAPI only after the routes and their response behaviour have been verified.
