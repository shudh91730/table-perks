# Table Perks

Build a sleek, high-conversion QR Code Restaurant Ordering Web Application with an integrated Kitchen Display System (KDS), Admin Menu Controller, and an interactive "Wait & Win" mini-game lounge designed to drive high-margin upsells and customer retention.

Tech Stack: React, Tailwind CSS, Lucide React icons, Framer Motion (for fluid animations and micro-interactions), Canvas Confetti, and Supabase for real-time backend persistence.

---

### Global Design & Aesthetic Standards
- **Style:** Modern, premium dark-luxe aesthetic (zinc-950/slate-950 base, warm amber/emerald accents, subtle frosted glassmorphism).
- **Animations (Framer Motion):**
  - Smooth page transitions and floating badges.
  - Interactive cards: on hover, apply a smooth scale-down effect (`scale-[0.98]` or smooth zoom-out/lift) with subtle glowing borders.
  - Haptic-feel button press animations (`whileTap={{ scale: 0.95 }}`).
  - Confetti explosions on game wins.
- **Top Navigation Bar:**
  - Sticky glassmorphic navbar (`backdrop-blur-md bg-zinc-950/80 border-b border-zinc-800`).
  - Left: Sleek restaurant logo + Table indicator badge (e.g., "Table 04").
  - Center/Right Links:
    - "Menu"
    - "My Order" (with live status pulse indicator)
    - "Lounge & Games" (with a flashing glowing badge like "Play & Win")
    - Floating Cart icon with real-time item counter bubble.

---

### Database Schema (Supabase)
Create the tables with proper Row Level Security (RLS) policies:

1. `categories` (`id`, `name`, `sort_order`)
2. `menu_items` (`id`, `category_id`, `name`, `description`, `price`, `image_url`, `is_veg`, `is_available`, `is_secret_menu` [default: false])
3. `orders` (`id`, `short_id`, `table_number`, `total_amount`, `status` ['received', 'preparing', 'completed', 'cancelled'], `game_played` [boolean, default: false], `created_at`)
4. `order_items` (`id`, `order_id`, `menu_item_id`, `item_name`, `quantity`, `unit_price`, `customization_note`, `is_reward_item` [boolean, default: false])
5. `game_vouchers` (`id`, `table_number`, `order_id`, `reward_type`, `voucher_code`, `is_redeemed`, `created_at`)

Seed realistic demo data: at least 4 regular categories, 10 delicious dishes, and 2 exclusive high-margin signature dishes tagged with `is_secret_menu = true` (e.g., "Chef's Smoked Truffle Glaze Wings" and "Midnight Molten Crunch Bowl").

---

### 1. Customer Ordering Experience (`/menu?table=[number]`)
- Auto-extract table number from URL params (`?table=X`). Persist it in state/localStorage.
- Dynamic Hero Banner highlighting today's chef specials with smooth carousel animations.
- Category tabs that snap and scroll smoothly to corresponding sections.
- Dish Cards:
  - Clean food photography, dietary tags (Veg green dot / Non-veg red triangle), price, description.
  - Hover micro-interactions: smooth scale, soft shadow blooming.
  - "Add to Cart" opens a modal for spicy/customization notes and quantity.
- Slide-out Cart Drawer with instant subtotal and a glowing "Send Order to Kitchen" action button.
- Once placed, redirect immediately to the Order Tracking Screen (`/order-status/:id`).

### 2. Order Tracking & "Wait & Win" Lounge Entry
- Shows real-time order status timeline ("Received" -> "Fired in Kitchen" -> "Ready to Serve") subscribed via Supabase Realtime.
- Displays an unmissable, animated celebration banner:
  *"Your food is being freshly prepared! Jump into the Table Lounge to win free drinks or unlock our Secret VIP Menu while you wait."*
- Unlocks the "Lounge & Games" section (`/games?order=[id]`) in the navigation bar.

### 3. "Wait & Win" Games Section (`/games`)
Ensure only 1 attempt per game per active order session using `localStorage` or checking `orders.game_played` to prevent abuse.

#### Game 1: The "10.00-Second Stop-Clock"
- **Gameplay:** A massive, sleek digital stopwatch displaying `00:00:00` with high-fps millisecond count.
- The customer taps "START", then must hit "STOP" exactly when the timer hits `10:00:00`.
- **Result Logic:**
  - **Exact `10:00:00` (Grand Prize):** Triggers confetti. Unlocks a voucher for "100% Off Meal (Up to $40)".
  - **Near Miss (`09.95` to `10.05`):** "So close! You won a Free Chilled Beverage!" Displays a one-click button: *"Claim & Add Soda to Kitchen Ticket"*. Clicking it instantly inserts the item into `order_items` tagged as `is_reward_item = true` with $0 price, triggering an update on the kitchen screen.
  - **Miss:** Encouraging message: *"Great reflex! Show this screen to your server for our complimentary house fortune cookie."*

#### Game 2: The "Secret Chef's Match" (Unlocks Secret VIP Menu)
- **Gameplay:** A stylish 3x3 memory card-flip game matching restaurant dish icons within 25 seconds.
- **The Reward:**
  - Winning does NOT discount existing items. Instead, it unlocks the hidden **"Chef's Secret Menu"** tab directly on their table.
  - Displays exclusive, limited-batch dishes and desserts with a single-click *"Order Secret Special"* button.
  - This boosts the table's total bill by driving high-margin impulse orders while giving diners a VIP feeling.

### 4. Kitchen Display System (`/kitchen`)
- Purpose-built for kitchen line tablets with a high-contrast dark theme (zinc-950).
- "Start Shift" audio unlock button in header.
- **Audio Chime:** Plays a crisp notification sound whenever Supabase Realtime detects a new order or a game add-on.
- **Kanban Columns:** "New Orders", "Cooking", "Ready for Server".
- **Ticket Cards:**
  - Giant table number badge (e.g., "TABLE 4").
  - Live count-up timer in minutes. Flashes red if past 15 minutes.
  - Item checklist with strikethrough toggle on tap.
  - Prominent badge if an item was added as a "Game Reward" so cooks prioritize it immediately.
  - Big action button to advance ticket stage.

### 5. Admin & QR Management (`/admin`)
- PIN-protected screen (Default PIN: `1234`).
- **Live Stock Switcher:** Toggle `is_available` on any dish; instantly reflects on customer menus without page refresh.
- **Secret Menu Toggle:** Switch items into the Secret VIP pool.
- **QR Code Studio:** Enter table numbers (1–30) and render downloadable, high-res QR codes linking directly to the table's unique menu link with a clean print template.
- **Revenue Snapshot:** Quick view of today's total orders, gross sales, and redeemed game rewards.

Keep code organized, modular, fully typed, responsive on both mobile and tablet displays, with zero runtime errors.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/164f94a4-f5ea-4f36-afcb-44a37ca70857).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
