-- Hide leftover QA/test listings (cities such as "QaCity91068" or
-- "QaVideoCity4728") from the Doorbell feed and filter menus before the demo.
--
-- It only unpublishes: nothing is deleted, and the listings keep their photos,
-- likes and matches. To undo, set published = true again for the IDs listed by
-- the first query.
--
-- Run it in the database provider's SQL console, or with psql (see demo/README.md).

-- 1. Preview what will be hidden.
SELECT l.id, l.city, l.neighborhood, l.monthly_price, u.email AS owner_email
FROM rental_listing l
JOIN "user" u ON u.id = l.owner_id
WHERE l.published
    AND (l.city ~* '^\s*qa' OR l.neighborhood ~* '^\s*qa'
        OR l.city ~* 'test' OR l.neighborhood ~* 'test')
ORDER BY l.id;

-- 2. Unpublish them.
UPDATE rental_listing
SET published = FALSE
WHERE published
    AND (city ~* '^\s*qa' OR neighborhood ~* '^\s*qa'
        OR city ~* 'test' OR neighborhood ~* 'test');
