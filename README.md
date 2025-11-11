## Nest
Removes a lot of manual boilerplate and gives more time to focus on actual business rules implementation.

## Session
I've used JWT for credentials on most projects, wanted to apply the Session (server side) management of credentials this time for experimentation mostly.
It needs database storage in a real application to ensure scalability, memory store is ok for this demo thou.

## SQL
I've preferred a SQL database, since all entities have a rigid schema it's the best option performance wise.

## Kysely ORM
Manages database connection but keeps query construction closer to real SQL, which eliminates the need to learn the ORM way to do things and the problems that come with that.

