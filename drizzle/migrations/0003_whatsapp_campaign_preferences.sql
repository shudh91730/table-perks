CREATE TABLE public.whatsapp_campaign_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  birthday_enabled boolean NOT NULL DEFAULT false,
  birthday_offer text NOT NULL DEFAULT '10% off a dish' CHECK (char_length(birthday_offer) BETWEEN 1 AND 160),
  winback_enabled boolean NOT NULL DEFAULT false,
  winback_after_days integer NOT NULL DEFAULT 30 CHECK (winback_after_days BETWEEN 1 AND 365),
  winback_offer text NOT NULL DEFAULT '10% off a dish' CHECK (char_length(winback_offer) BETWEEN 1 AND 160),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.whatsapp_campaign_settings TO service_role;
ALTER TABLE public.whatsapp_campaign_settings ENABLE ROW LEVEL SECURITY;
INSERT INTO public.whatsapp_campaign_settings (id) VALUES (1);

CREATE TABLE public.whatsapp_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 text NOT NULL UNIQUE CHECK (phone_e164 ~ '^\\+[1-9][0-9]{7,14}$'),
  birthday date,
  opted_in boolean NOT NULL DEFAULT false,
  opted_in_at timestamptz,
  opted_out_at timestamptz,
  consent_updated_at timestamptz,
  last_visit_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX whatsapp_subscribers_opted_in_birthday_idx ON public.whatsapp_subscribers (birthday) WHERE opted_in = true;
CREATE INDEX whatsapp_subscribers_opted_in_last_visit_idx ON public.whatsapp_subscribers (last_visit_at) WHERE opted_in = true;
GRANT ALL ON public.whatsapp_subscribers TO service_role;
ALTER TABLE public.whatsapp_subscribers ENABLE ROW LEVEL SECURITY;