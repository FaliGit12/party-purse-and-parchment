CREATE OR REPLACE FUNCTION public.record_economy_transaction(
  _campaign_id uuid,
  _transaction_type text,
  _description text,
  _gold integer,
  _silver integer,
  _copper integer,
  _character_id uuid DEFAULT NULL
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

REVOKE EXECUTE ON FUNCTION public.record_economy_transaction(uuid, text, text, integer, integer, integer, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.record_economy_transaction(uuid, text, text, integer, integer, integer, uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.transfer_inventory_item(
  _item_id uuid,
  _quantity integer,
  _target_character_id uuid DEFAULT NULL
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

REVOKE EXECUTE ON FUNCTION public.transfer_inventory_item(uuid, integer, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.transfer_inventory_item(uuid, integer, uuid) TO authenticated, service_role;
