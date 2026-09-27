ALTER TABLE public.menu_items ADD COLUMN rating numeric NOT NULL DEFAULT 4.2;
COMMENT ON COLUMN public.menu_items.rating IS 'Average customer rating, 0-5, used for menu sorting';