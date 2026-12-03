-- There is no studio: a Meeting is a call or at the venue. Studio meetings become calls.
UPDATE meetings SET format = 'call' WHERE format = 'studio';
