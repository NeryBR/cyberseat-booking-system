# Club operations

Nurali owns this module. Implement assigned-club working hours, maintenance intervals and club reservation queries here. Pass an assigned administrator’s pre-start cancellation request to the booking module with the actor and required reason. Revalidate the assignment under guard and retain the audit record.

Booking and maintenance share the same station guards. Working-hours and club-state changes use the club guard before inspecting affected bookings. Reject a conflicting change rather than silently cancelling a confirmed reservation. A post-start cancellation remains out of scope. See [ADM-08 and ADM-09](../../../../../docs/requirements/administrative-requirements.md).

Traceability covers SC-08 through SC-11, BR-09/10 and ECR-8/ECR-23. Coordinate database and overlap rules with Alibi and interface behaviour with Mansur.
