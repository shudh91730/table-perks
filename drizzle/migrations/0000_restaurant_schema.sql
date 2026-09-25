CREATE TABLE public.categories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, sort_order int NOT NULL DEFAULT 0);
CREATE TABLE public.menu_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL, name text NOT NULL, description text NOT NULL DEFAULT '', price numeric(10,2) NOT NULL DEFAULT 0, image_url text, is_veg boolean NOT NULL DEFAULT false, is_available boolean NOT NULL DEFAULT true, is_secret_menu boolean NOT NULL DEFAULT false);
CREATE TABLE public.orders (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), short_id text NOT NULL DEFAULT upper(substr(md5(random()::text),1,5)), table_number int NOT NULL, total_amount numeric(10,2) NOT NULL DEFAULT 0, status text NOT NULL DEFAULT 'received' CHECK (status IN ('received','preparing','completed','cancelled')), game_played boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.order_items (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE, menu_item_id uuid REFERENCES public.menu_items(id) ON DELETE SET NULL, item_name text NOT NULL, quantity int NOT NULL DEFAULT 1, unit_price numeric(10,2) NOT NULL DEFAULT 0, customization_note text, is_reward_item boolean NOT NULL DEFAULT false, is_done boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE public.game_vouchers (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), table_number int NOT NULL, order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE, reward_type text NOT NULL, voucher_code text NOT NULL, is_redeemed boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());

GRANT SELECT ON public.categories, public.menu_items TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.orders, public.order_items, public.game_vouchers TO anon, authenticated;
GRANT ALL ON public.categories, public.menu_items, public.orders, public.order_items, public.game_vouchers TO service_role;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_vouchers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read categories" ON public.categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public read menu" ON public.menu_items FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public read orders" ON public.orders FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public create orders" ON public.orders FOR INSERT TO anon, authenticated WITH CHECK (status = 'received' AND table_number BETWEEN 1 AND 99);
CREATE POLICY "public update orders" ON public.orders FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "public read items" ON public.order_items FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public create items" ON public.order_items FOR INSERT TO anon, authenticated WITH CHECK (quantity BETWEEN 1 AND 50 AND (is_reward_item = false OR unit_price = 0));
CREATE POLICY "public update items" ON public.order_items FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "public read vouchers" ON public.game_vouchers FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "public create vouchers" ON public.game_vouchers FOR INSERT TO anon, authenticated WITH CHECK (is_redeemed = false);
CREATE POLICY "public update vouchers" ON public.game_vouchers FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);

ALTER TABLE public.orders REPLICA IDENTITY FULL;
ALTER TABLE public.order_items REPLICA IDENTITY FULL;
ALTER TABLE public.menu_items REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders, public.order_items, public.menu_items;

INSERT INTO public.categories (id, name, sort_order) VALUES
('11111111-0000-0000-0000-000000000001','Small Plates',1),
('11111111-0000-0000-0000-000000000002','Mains',2),
('11111111-0000-0000-0000-000000000003','Desserts',3),
('11111111-0000-0000-0000-000000000004','Drinks',4),
('11111111-0000-0000-0000-000000000005','Chef''s Secret',5);

INSERT INTO public.menu_items (category_id, name, description, price, image_url, is_veg, is_secret_menu) VALUES
('11111111-0000-0000-0000-000000000001','Charred Burrata','Heirloom tomatoes, basil oil, grilled sourdough.',14,'https://images.unsplash.com/photo-1608897013039-887f21d8c804?w=800&q=80',true,false),
('11111111-0000-0000-0000-000000000001','Korean Fried Cauliflower','Gochujang glaze, sesame, scallion.',11,'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=800&q=80',true,false),
('11111111-0000-0000-0000-000000000001','Crispy Pork Belly Bites','Five-spice, pickled chili, lime.',13,'https://images.unsplash.com/photo-1623653387945-2fd25214f8fc?w=800&q=80',false,false),
('11111111-0000-0000-0000-000000000002','Wood-Fired Margherita','San Marzano, fior di latte, basil.',18,'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800&q=80',true,false),
('11111111-0000-0000-0000-000000000002','Smash Burger Deluxe','Double patty, aged cheddar, house sauce, fries.',21,'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80',false,false),
('11111111-0000-0000-0000-000000000002','Miso Glazed Salmon','Black rice, charred bok choy, yuzu butter.',28,'https://images.unsplash.com/photo-1467003909585-2f8a72700288?w=800&q=80',false,false),
('11111111-0000-0000-0000-000000000002','Truffle Wild Mushroom Risotto','Arborio, parmesan, shaved black truffle.',24,'https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=800&q=80',true,false),
('11111111-0000-0000-0000-000000000003','Basque Cheesecake','Burnt top, berry compote.',10,'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=800&q=80',true,false),
('11111111-0000-0000-0000-000000000003','Dark Chocolate Fondant','Molten centre, vanilla bean gelato.',12,'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=800&q=80',true,false),
('11111111-0000-0000-0000-000000000004','Smoked Old Fashioned','Bourbon, demerara, orange, oak smoke.',15,'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=800&q=80',true,false),
('11111111-0000-0000-0000-000000000004','Yuzu Sparkling Soda','House-made yuzu syrup, soda, mint.',6,'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=800&q=80',true,false),
('11111111-0000-0000-0000-000000000005','Chef''s Smoked Truffle Glaze Wings','Limited batch. Hickory smoked, black truffle honey glaze, gold flake.',26,'https://images.unsplash.com/photo-1527477396000-e27163b481c2?w=800&q=80',false,true),
('11111111-0000-0000-0000-000000000005','Midnight Molten Crunch Bowl','Activated charcoal brownie, molten caramel, praline crunch, smoked salt.',19,'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800&q=80',true,true);