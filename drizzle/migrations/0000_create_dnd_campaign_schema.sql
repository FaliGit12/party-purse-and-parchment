-- 1. Role enum and user_roles table
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE INDEX user_roles_user_id_idx ON public.user_roles (user_id);

-- Security definer role checker (must exist before policies that call it)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE POLICY "Users and admins can read user roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

-- Shared updated_at trigger helper
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. Campaigns table
CREATE TABLE public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  treasury_gold integer NOT NULL DEFAULT 0 CHECK (treasury_gold >= 0),
  treasury_silver integer NOT NULL DEFAULT 0 CHECK (treasury_silver >= 0),
  treasury_copper integer NOT NULL DEFAULT 0 CHECK (treasury_copper >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;
GRANT ALL ON public.campaigns TO service_role;

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_campaigns_updated_at
BEFORE UPDATE ON public.campaigns
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed the initial campaign record
INSERT INTO public.campaigns (name, description)
VALUES (
  'Caminantes del horizonte',
  'Crónica privada de nuestra campaña de Dungeons & Dragons. Aquí reunimos a los aventureros, el tesoro del grupo, el inventario compartido y el diario de cada sesión.'
);

-- 3. Campaign members table (no FK to auth.users per schema rules)
CREATE TABLE public.campaign_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  member_email text NOT NULL DEFAULT '',
  joined_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (campaign_id, user_id)
);

GRANT SELECT, INSERT, DELETE ON public.campaign_members TO authenticated;
GRANT ALL ON public.campaign_members TO service_role;

ALTER TABLE public.campaign_members ENABLE ROW LEVEL SECURITY;

CREATE INDEX campaign_members_user_campaign_idx ON public.campaign_members (user_id, campaign_id);
CREATE INDEX campaign_members_campaign_idx ON public.campaign_members (campaign_id);

-- Security definer membership helper (avoids recursive RLS)
CREATE OR REPLACE FUNCTION public.user_campaign_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT campaign_id
  FROM public.campaign_members
  WHERE user_id = (SELECT auth.uid())
$$;

REVOKE EXECUTE ON FUNCTION public.user_campaign_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_campaign_ids() TO authenticated, service_role;

-- Policies for campaigns
CREATE POLICY "Members and admins can select campaigns"
ON public.campaigns
FOR SELECT
TO authenticated
USING (
  id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Admins can insert campaigns"
ON public.campaigns
FOR INSERT
TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins can update campaigns"
ON public.campaigns
FOR UPDATE
TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins can delete campaigns"
ON public.campaigns
FOR DELETE
TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- Policies for campaign_members
CREATE POLICY "Members and admins can select campaign members"
ON public.campaign_members
FOR SELECT
TO authenticated
USING (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Admins can insert campaign members"
ON public.campaign_members
FOR INSERT
TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins can delete campaign members"
ON public.campaign_members
FOR DELETE
TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- 4. Campaign invitations table
CREATE TABLE public.campaign_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  invited_email text,
  role public.app_role NOT NULL DEFAULT 'user',
  created_by uuid,
  used_by uuid,
  used_at timestamptz,
  expires_at timestamptz,
  revoked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_invitations TO authenticated;
GRANT ALL ON public.campaign_invitations TO service_role;

ALTER TABLE public.campaign_invitations ENABLE ROW LEVEL SECURITY;

CREATE INDEX campaign_invitations_campaign_created_idx ON public.campaign_invitations (campaign_id, created_at DESC);

CREATE POLICY "Admins can select invitations"
ON public.campaign_invitations
FOR SELECT
TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins can insert invitations"
ON public.campaign_invitations
FOR INSERT
TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins can update invitations"
ON public.campaign_invitations
FOR UPDATE
TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins can delete invitations"
ON public.campaign_invitations
FOR DELETE
TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- 5. Characters table
CREATE TABLE public.characters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  name text NOT NULL,
  player_name text NOT NULL,
  race text NOT NULL,
  character_class text NOT NULL,
  level integer NOT NULL DEFAULT 1 CHECK (level >= 1 AND level <= 20),
  description text NOT NULL DEFAULT '',
  gold integer NOT NULL DEFAULT 0 CHECK (gold >= 0),
  silver integer NOT NULL DEFAULT 0 CHECK (silver >= 0),
  copper integer NOT NULL DEFAULT 0 CHECK (copper >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.characters TO authenticated;
GRANT ALL ON public.characters TO service_role;

ALTER TABLE public.characters ENABLE ROW LEVEL SECURITY;

CREATE INDEX characters_campaign_name_idx ON public.characters (campaign_id, name);
CREATE INDEX characters_user_id_idx ON public.characters (user_id);

CREATE TRIGGER update_characters_updated_at
BEFORE UPDATE ON public.characters
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Members and admins can select characters"
ON public.characters
FOR SELECT
TO authenticated
USING (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Owners and admins can insert characters"
ON public.characters
FOR INSERT
TO authenticated
WITH CHECK (
  (campaign_id IN (SELECT public.user_campaign_ids()) AND user_id = (SELECT auth.uid()))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Owners and admins can update characters"
ON public.characters
FOR UPDATE
TO authenticated
USING (
  (campaign_id IN (SELECT public.user_campaign_ids()) AND user_id = (SELECT auth.uid()))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
)
WITH CHECK (
  (campaign_id IN (SELECT public.user_campaign_ids()) AND user_id = (SELECT auth.uid()))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Owners and admins can delete characters"
ON public.characters
FOR DELETE
TO authenticated
USING (
  (campaign_id IN (SELECT public.user_campaign_ids()) AND user_id = (SELECT auth.uid()))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

-- 6. Inventory items table (character_id NULL = shared group inventory)
CREATE TABLE public.inventory_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid REFERENCES public.characters(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (category IN ('armas', 'armaduras', 'pociones', 'objetos_magicos', 'materiales', 'otros')),
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity >= 1),
  weight numeric(10,2) NOT NULL DEFAULT 0 CHECK (weight >= 0),
  value_gold numeric(12,2) NOT NULL DEFAULT 0 CHECK (value_gold >= 0),
  updated_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.inventory_items TO authenticated;
GRANT ALL ON public.inventory_items TO service_role;

ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;

CREATE INDEX inventory_items_campaign_char_idx ON public.inventory_items (campaign_id, character_id);
CREATE INDEX inventory_items_character_idx ON public.inventory_items (character_id);

CREATE TRIGGER update_inventory_items_updated_at
BEFORE UPDATE ON public.inventory_items
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Members and admins can select inventory items"
ON public.inventory_items
FOR SELECT
TO authenticated
USING (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Members can insert shared or own inventory items"
ON public.inventory_items
FOR INSERT
TO authenticated
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  OR (
    campaign_id IN (SELECT public.user_campaign_ids())
    AND (
      character_id IS NULL
      OR character_id IN (SELECT c.id FROM public.characters c WHERE c.user_id = (SELECT auth.uid()))
    )
  )
);

CREATE POLICY "Members can update shared or own inventory items"
ON public.inventory_items
FOR UPDATE
TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  OR (
    campaign_id IN (SELECT public.user_campaign_ids())
    AND (
      character_id IS NULL
      OR character_id IN (SELECT c.id FROM public.characters c WHERE c.user_id = (SELECT auth.uid()))
    )
  )
)
WITH CHECK (
  (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  OR (
    campaign_id IN (SELECT public.user_campaign_ids())
    AND (
      character_id IS NULL
      OR character_id IN (SELECT c.id FROM public.characters c WHERE c.user_id = (SELECT auth.uid()))
    )
  )
);

CREATE POLICY "Members can delete shared or own inventory items"
ON public.inventory_items
FOR DELETE
TO authenticated
USING (
  (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  OR (
    campaign_id IN (SELECT public.user_campaign_ids())
    AND (
      character_id IS NULL
      OR character_id IN (SELECT c.id FROM public.characters c WHERE c.user_id = (SELECT auth.uid()))
    )
  )
);

-- 7. Economy transactions table (character_id NULL = shared treasury)
CREATE TABLE public.economy_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  character_id uuid REFERENCES public.characters(id) ON DELETE SET NULL,
  transaction_type text NOT NULL CHECK (transaction_type IN ('compra', 'venta', 'recompensa', 'gasto')),
  description text NOT NULL,
  gold integer NOT NULL DEFAULT 0 CHECK (gold >= 0),
  silver integer NOT NULL DEFAULT 0 CHECK (silver >= 0),
  copper integer NOT NULL DEFAULT 0 CHECK (copper >= 0),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, DELETE ON public.economy_transactions TO authenticated;
GRANT ALL ON public.economy_transactions TO service_role;

ALTER TABLE public.economy_transactions ENABLE ROW LEVEL SECURITY;

CREATE INDEX economy_transactions_campaign_created_idx ON public.economy_transactions (campaign_id, created_at DESC);
CREATE INDEX economy_transactions_character_idx ON public.economy_transactions (character_id);

CREATE POLICY "Members and admins can select economy transactions"
ON public.economy_transactions
FOR SELECT
TO authenticated
USING (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Admins can insert economy transactions directly"
ON public.economy_transactions
FOR INSERT
TO authenticated
WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "Admins can delete economy transactions"
ON public.economy_transactions
FOR DELETE
TO authenticated
USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

-- 8. Campaign journal: sessions
CREATE TABLE public.campaign_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  session_number integer NOT NULL CHECK (session_number >= 1),
  title text NOT NULL,
  session_date date NOT NULL DEFAULT CURRENT_DATE,
  summary text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_sessions TO authenticated;
GRANT ALL ON public.campaign_sessions TO service_role;

ALTER TABLE public.campaign_sessions ENABLE ROW LEVEL SECURITY;

CREATE INDEX campaign_sessions_campaign_num_idx ON public.campaign_sessions (campaign_id, session_number DESC);

CREATE TRIGGER update_campaign_sessions_updated_at
BEFORE UPDATE ON public.campaign_sessions
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Members and admins can select sessions"
ON public.campaign_sessions
FOR SELECT
TO authenticated
USING (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Members and admins can insert sessions"
ON public.campaign_sessions
FOR INSERT
TO authenticated
WITH CHECK (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Authors and admins can update sessions"
ON public.campaign_sessions
FOR UPDATE
TO authenticated
USING (
  (campaign_id IN (SELECT public.user_campaign_ids()) AND created_by = (SELECT auth.uid()))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
)
WITH CHECK (
  (campaign_id IN (SELECT public.user_campaign_ids()) AND created_by = (SELECT auth.uid()))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Authors and admins can delete sessions"
ON public.campaign_sessions
FOR DELETE
TO authenticated
USING (
  (campaign_id IN (SELECT public.user_campaign_ids()) AND created_by = (SELECT auth.uid()))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

-- 9. Campaign journal: quests
CREATE TABLE public.campaign_quests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'activa' CHECK (status IN ('activa', 'completada')),
  reward text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_quests TO authenticated;
GRANT ALL ON public.campaign_quests TO service_role;

ALTER TABLE public.campaign_quests ENABLE ROW LEVEL SECURITY;

CREATE INDEX campaign_quests_campaign_status_idx ON public.campaign_quests (campaign_id, status, created_at DESC);

CREATE TRIGGER update_campaign_quests_updated_at
BEFORE UPDATE ON public.campaign_quests
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Members and admins can select quests"
ON public.campaign_quests
FOR SELECT
TO authenticated
USING (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Members and admins can insert quests"
ON public.campaign_quests
FOR INSERT
TO authenticated
WITH CHECK (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Members and admins can update quests"
ON public.campaign_quests
FOR UPDATE
TO authenticated
USING (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
)
WITH CHECK (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Authors and admins can delete quests"
ON public.campaign_quests
FOR DELETE
TO authenticated
USING (
  (campaign_id IN (SELECT public.user_campaign_ids()) AND created_by = (SELECT auth.uid()))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

-- 10. Campaign journal: NPCs and important places
CREATE TABLE public.campaign_lore (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  entry_type text NOT NULL CHECK (entry_type IN ('npc', 'lugar')),
  name text NOT NULL,
  subtitle text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_lore TO authenticated;
GRANT ALL ON public.campaign_lore TO service_role;

ALTER TABLE public.campaign_lore ENABLE ROW LEVEL SECURITY;

CREATE INDEX campaign_lore_campaign_type_idx ON public.campaign_lore (campaign_id, entry_type, name);

CREATE TRIGGER update_campaign_lore_updated_at
BEFORE UPDATE ON public.campaign_lore
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Members and admins can select lore"
ON public.campaign_lore
FOR SELECT
TO authenticated
USING (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Members and admins can insert lore"
ON public.campaign_lore
FOR INSERT
TO authenticated
WITH CHECK (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Members and admins can update lore"
ON public.campaign_lore
FOR UPDATE
TO authenticated
USING (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
)
WITH CHECK (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Authors and admins can delete lore"
ON public.campaign_lore
FOR DELETE
TO authenticated
USING (
  (campaign_id IN (SELECT public.user_campaign_ids()) AND created_by = (SELECT auth.uid()))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

-- 11. Activity log table
CREATE TABLE public.campaign_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  actor_id uuid,
  actor_label text NOT NULL,
  action_type text NOT NULL CHECK (action_type IN ('personaje', 'inventario', 'economia', 'diario', 'campana')),
  summary text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.campaign_activity TO authenticated;
GRANT ALL ON public.campaign_activity TO service_role;

ALTER TABLE public.campaign_activity ENABLE ROW LEVEL SECURITY;

CREATE INDEX campaign_activity_campaign_created_idx ON public.campaign_activity (campaign_id, created_at DESC);

CREATE POLICY "Members and admins can select activity"
ON public.campaign_activity
FOR SELECT
TO authenticated
USING (
  campaign_id IN (SELECT public.user_campaign_ids())
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

CREATE POLICY "Members and admins can insert activity"
ON public.campaign_activity
FOR INSERT
TO authenticated
WITH CHECK (
  (campaign_id IN (SELECT public.user_campaign_ids()) AND actor_id = (SELECT auth.uid()))
  OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
);

-- 12. Atomic RPC: accept campaign invitation
CREATE OR REPLACE FUNCTION public.accept_campaign_invitation(_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  _clean_code text := upper(trim(coalesce(_code, '')));
  _inv public.campaign_invitations%ROWTYPE;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión para usar una invitación.';
  END IF;

  IF _clean_code = '' THEN
    RAISE EXCEPTION 'Introduce un código de invitación válido.';
  END IF;

  SELECT *
  INTO _inv
  FROM public.campaign_invitations
  WHERE upper(code) = _clean_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'El código de invitación no existe.';
  END IF;

  IF _inv.revoked THEN
    RAISE EXCEPTION 'Esta invitación ha sido revocada.';
  END IF;

  IF _inv.used_at IS NOT NULL THEN
    RAISE EXCEPTION 'Esta invitación ya fue utilizada.';
  END IF;

  IF _inv.expires_at IS NOT NULL AND _inv.expires_at < now() THEN
    RAISE EXCEPTION 'Esta invitación ha caducado.';
  END IF;

  IF _inv.invited_email IS NOT NULL AND trim(_inv.invited_email) <> '' AND lower(trim(_inv.invited_email)) <> _email THEN
    RAISE EXCEPTION 'Esta invitación está reservada para otro correo electrónico.';
  END IF;

  INSERT INTO public.campaign_members (campaign_id, user_id, member_email)
  VALUES (_inv.campaign_id, _uid, _email)
  ON CONFLICT (campaign_id, user_id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (_uid, _inv.role)
  ON CONFLICT (user_id, role) DO NOTHING;

  UPDATE public.campaign_invitations
  SET used_by = _uid, used_at = now()
  WHERE id = _inv.id;

  INSERT INTO public.campaign_activity (campaign_id, actor_id, actor_label, action_type, summary)
  VALUES (
    _inv.campaign_id,
    _uid,
    coalesce(nullif(_email, ''), 'Aventurero'),
    'campana',
    CASE WHEN _inv.role = 'admin'
      THEN 'Se unió a la campaña como Dungeon Master.'
      ELSE 'Se unió a la campaña mediante invitación.'
    END
  );

  RETURN _inv.campaign_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.accept_campaign_invitation(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.accept_campaign_invitation(text) TO authenticated, service_role;

-- 13. Atomic RPC: record economy transaction and update coin pouch/treasury
CREATE OR REPLACE FUNCTION public.record_economy_transaction(
  _campaign_id uuid,
  _character_id uuid,
  _transaction_type text,
  _description text,
  _gold integer,
  _silver integer,
  _copper integer
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _email text := coalesce(nullif(auth.jwt() ->> 'email', ''), 'Aventurero');
  _is_admin boolean;
  _is_member boolean;
  _char public.characters%ROWTYPE;
  _camp public.campaigns%ROWTYPE;
  _cur_g integer;
  _cur_s integer;
  _cur_c integer;
  _new_g integer;
  _new_s integer;
  _new_c integer;
  _cur_total integer;
  _delta_total integer;
  _rem integer;
  _tx_id uuid;
  _target_label text;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión para registrar movimientos.';
  END IF;

  IF _transaction_type NOT IN ('compra', 'venta', 'recompensa', 'gasto') THEN
    RAISE EXCEPTION 'Tipo de operación no válido.';
  END IF;

  IF trim(coalesce(_description, '')) = '' THEN
    RAISE EXCEPTION 'Añade una descripción para la operación.';
  END IF;

  IF _gold < 0 OR _silver < 0 OR _copper < 0 THEN
    RAISE EXCEPTION 'Las monedas no pueden ser negativas.';
  END IF;

  _delta_total := (_gold * 100) + (_silver * 10) + _copper;
  IF _delta_total <= 0 THEN
    RAISE EXCEPTION 'Indica al menos una moneda en la operación.';
  END IF;

  _is_admin := public.has_role(_uid, 'admin');
  SELECT EXISTS (
    SELECT 1 FROM public.campaign_members
    WHERE campaign_id = _campaign_id AND user_id = _uid
  ) INTO _is_member;

  IF NOT _is_admin AND NOT _is_member THEN
    RAISE EXCEPTION 'No tienes permiso en esta campaña.';
  END IF;

  IF _character_id IS NULL THEN
    SELECT * INTO _camp FROM public.campaigns WHERE id = _campaign_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Campaña no encontrada.';
    END IF;
    _cur_g := _camp.treasury_gold;
    _cur_s := _camp.treasury_silver;
    _cur_c := _camp.treasury_copper;
    _target_label := 'Tesoro compartido';
  ELSE
    SELECT * INTO _char FROM public.characters WHERE id = _character_id AND campaign_id = _campaign_id FOR UPDATE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Personaje no encontrado.';
    END IF;
    IF NOT _is_admin AND _char.user_id <> _uid THEN
      RAISE EXCEPTION 'Solo puedes modificar el dinero de tus propios personajes o del tesoro compartido.';
    END IF;
    _cur_g := _char.gold;
    _cur_s := _char.silver;
    _cur_c := _char.copper;
    _target_label := _char.name;
  END IF;

  IF _transaction_type IN ('venta', 'recompensa') THEN
    _new_g := _cur_g + _gold;
    _new_s := _cur_s + _silver;
    _new_c := _cur_c + _copper;
  ELSE
    _cur_total := (_cur_g * 100) + (_cur_s * 10) + _cur_c;
    IF _cur_total < _delta_total THEN
      RAISE EXCEPTION 'Fondos insuficientes en %.', _target_label;
    END IF;
    IF _cur_g >= _gold AND _cur_s >= _silver AND _cur_c >= _copper THEN
      _new_g := _cur_g - _gold;
      _new_s := _cur_s - _silver;
      _new_c := _cur_c - _copper;
    ELSE
      _rem := _cur_total - _delta_total;
      _new_g := _rem / 100;
      _new_s := (_rem % 100) / 10;
      _new_c := _rem % 10;
    END IF;
  END IF;

  IF _character_id IS NULL THEN
    UPDATE public.campaigns
    SET treasury_gold = _new_g, treasury_silver = _new_s, treasury_copper = _new_c
    WHERE id = _campaign_id;
  ELSE
    UPDATE public.characters
    SET gold = _new_g, silver = _new_s, copper = _new_c
    WHERE id = _character_id;
  END IF;

  INSERT INTO public.economy_transactions (
    campaign_id, character_id, transaction_type, description, gold, silver, copper, created_by
  )
  VALUES (
    _campaign_id, _character_id, _transaction_type, trim(_description), _gold, _silver, _copper, _uid
  )
  RETURNING id INTO _tx_id;

  INSERT INTO public.campaign_activity (campaign_id, actor_id, actor_label, action_type, summary)
  VALUES (
    _campaign_id,
    _uid,
    _email,
    'economia',
    format('%s (%s): %s — %s PO, %s PP, %s PC', initcap(_transaction_type), _target_label, trim(_description), _gold, _silver, _copper)
  );

  RETURN _tx_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.record_economy_transaction(uuid, uuid, text, text, integer, integer, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.record_economy_transaction(uuid, uuid, text, text, integer, integer, integer) TO authenticated, service_role;

-- 14. Atomic RPC: transfer inventory item between characters / shared stash
CREATE OR REPLACE FUNCTION public.transfer_inventory_item(
  _item_id uuid,
  _target_character_id uuid,
  _quantity integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _email text := coalesce(nullif(auth.jwt() ->> 'email', ''), 'Aventurero');
  _is_admin boolean;
  _is_member boolean;
  _item public.inventory_items%ROWTYPE;
  _src_char public.characters%ROWTYPE;
  _dst_char public.characters%ROWTYPE;
  _existing_target_id uuid;
  _src_label text;
  _dst_label text;
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Debes iniciar sesión para transferir objetos.';
  END IF;

  IF _quantity IS NULL OR _quantity < 1 THEN
    RAISE EXCEPTION 'La cantidad a transferir debe ser al menos 1.';
  END IF;

  SELECT * INTO _item FROM public.inventory_items WHERE id = _item_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Objeto no encontrado.';
  END IF;

  IF _quantity > _item.quantity THEN
    RAISE EXCEPTION 'No hay suficientes unidades para transferir.';
  END IF;

  IF (_item.character_id IS NULL AND _target_character_id IS NULL) OR (_item.character_id = _target_character_id) THEN
    RAISE EXCEPTION 'El origen y el destino de la transferencia son iguales.';
  END IF;

  _is_admin := public.has_role(_uid, 'admin');
  SELECT EXISTS (
    SELECT 1 FROM public.campaign_members
    WHERE campaign_id = _item.campaign_id AND user_id = _uid
  ) INTO _is_member;

  IF NOT _is_admin AND NOT _is_member THEN
    RAISE EXCEPTION 'No tienes permiso en esta campaña.';
  END IF;

  IF _item.character_id IS NULL THEN
    _src_label := 'Inventario compartido';
  ELSE
    SELECT * INTO _src_char FROM public.characters WHERE id = _item.character_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Personaje de origen no encontrado.';
    END IF;
    IF NOT _is_admin AND _src_char.user_id <> _uid THEN
      RAISE EXCEPTION 'Solo puedes transferir objetos de tus propios personajes o del inventario compartido.';
    END IF;
    _src_label := _src_char.name;
  END IF;

  IF _target_character_id IS NULL THEN
    _dst_label := 'Inventario compartido';
  ELSE
    SELECT * INTO _dst_char FROM public.characters WHERE id = _target_character_id AND campaign_id = _item.campaign_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Personaje de destino no encontrado.';
    END IF;
    _dst_label := _dst_char.name;
  END IF;

  -- Check if identical item already exists at destination
  SELECT id INTO _existing_target_id
  FROM public.inventory_items
  WHERE campaign_id = _item.campaign_id
    AND character_id IS NOT DISTINCT FROM _target_character_id
    AND lower(name) = lower(_item.name)
    AND category = _item.category
    AND weight = _item.weight
    AND value_gold = _item.value_gold
  LIMIT 1
  FOR UPDATE;

  IF _quantity = _item.quantity THEN
    IF _existing_target_id IS NOT NULL THEN
      UPDATE public.inventory_items
      SET quantity = quantity + _quantity, updated_by = _uid
      WHERE id = _existing_target_id;
      DELETE FROM public.inventory_items WHERE id = _item.id;
    ELSE
      UPDATE public.inventory_items
      SET character_id = _target_character_id, updated_by = _uid
      WHERE id = _item.id;
    END IF;
  ELSE
    UPDATE public.inventory_items
    SET quantity = quantity - _quantity, updated_by = _uid
    WHERE id = _item.id;

    IF _existing_target_id IS NOT NULL THEN
      UPDATE public.inventory_items
      SET quantity = quantity + _quantity, updated_by = _uid
      WHERE id = _existing_target_id;
    ELSE
      INSERT INTO public.inventory_items (
        campaign_id, character_id, name, description, category, quantity, weight, value_gold, updated_by
      )
      VALUES (
        _item.campaign_id, _target_character_id, _item.name, _item.description, _item.category, _quantity, _item.weight, _item.value_gold, _uid
      );
    END IF;
  END IF;

  INSERT INTO public.campaign_activity (campaign_id, actor_id, actor_label, action_type, summary)
  VALUES (
    _item.campaign_id,
    _uid,
    _email,
    'inventario',
    format('Transfirió %s × %s de %s a %s', _quantity, _item.name, _src_label, _dst_label)
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.transfer_inventory_item(uuid, uuid, integer) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.transfer_inventory_item(uuid, uuid, integer) TO authenticated, service_role;

-- 15. Enable Realtime for campaign tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.campaigns;
ALTER PUBLICATION supabase_realtime ADD TABLE public.characters;
ALTER PUBLICATION supabase_realtime ADD TABLE public.inventory_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.economy_transactions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.campaign_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.campaign_quests;
ALTER PUBLICATION supabase_realtime ADD TABLE public.campaign_lore;
ALTER PUBLICATION supabase_realtime ADD TABLE public.campaign_activity;
