# Identity and access

Nurali owns this module. Future authentication/session integration, reservation-owner checks and assigned-club policies belong here.

The [permission matrix](../../../../../docs/requirements/roles-and-permissions.md) governs access. A superadministrator may provision clubs, manage activation and time zones and grant or revoke assignments. They require their own active assignment to perform club operations. No assignment permits reading another club’s operational records.

Every protected operation must check the actor and requested object. Visitors may access only their own bookings. Administrators operate only on assigned clubs. Coordinate assignment revocation with the transaction guards used by the affected writes. Choose and document the final authentication mechanism in the implementation. It is not provided by this scaffold.

Traceability covers SC-07/14, BR-07/08 and NFR-02. Full administrative permissions remain ECR-8.
