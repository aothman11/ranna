-- "Ring again": number of times the customer's phone has been rung (1 on Ready, +1 per re-ring).
alter table orders add column rings int not null default 0;
