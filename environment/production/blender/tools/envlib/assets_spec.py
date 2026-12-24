"""Single source of truth for library asset identifiers, sizes and roles.

Sizes are (width X, depth Y, height Z) in metres in Blender axes.  The asset
builder generates geometry to these sizes; environment and kit layouts place
instances by id.  ``collide`` is the collision primitive the viewer and
extraction tools use: box, cylinder (radius = max(w, d) / 2) or None.
Nothing here asserts a historical or botanical identification; names are
generic production labels (evidence status INTERPRETED).
"""

ASSETS = {
    # ---- rocks --------------------------------------------------------------
    "rock_boulder_a": ("rock", (3.2, 2.8, 2.2), "cylinder", "rock_bedrock"),
    "rock_boulder_b": ("rock", (4.8, 4.2, 3.4), "cylinder", "rock_bedrock"),
    "rock_boulder_c": ("rock", (1.8, 1.6, 1.2), "cylinder", "rock_eroded"),
    "rock_slab_a": ("rock", (5.5, 3.6, 1.1), "box", "rock_bedrock"),
    "rock_outcrop_a": ("rock", (11.0, 8.0, 6.5), "cylinder", "rock_bedrock"),
    "rock_rubble_a": ("rock", (2.6, 2.4, 0.7), None, "rock_eroded"),
    "rock_pebbles_a": ("micro", (0.9, 0.9, 0.12), None, "rock_eroded"),
    "rock_coastal_a": ("rock", (3.4, 3.0, 1.8), "cylinder", "rock_coastal"),
    "rock_coastal_b": ("rock", (5.0, 4.0, 1.0), "box", "rock_coastal"),
    "rock_seabed_a": ("rock", (2.4, 2.2, 1.3), "cylinder", "seabed_rock"),
    "coral_head_a": ("rock", (1.8, 1.8, 1.1), "cylinder", "coral_reef"),
    # ---- vegetation ---------------------------------------------------------
    "shrub_desert_a": ("shrub", (1.6, 1.6, 0.9), None, "veg_twig"),
    "shrub_desert_b": ("shrub", (1.0, 1.0, 0.6), None, "veg_twig"),
    "shrub_tamarisk_a": ("shrub", (3.0, 3.0, 2.4), None, "veg_leaf_grey"),
    "bush_hedge_a": ("shrub", (1.8, 1.8, 1.3), None, "veg_leaf_green"),
    "weed_wild_a": ("micro", (0.7, 0.7, 0.5), None, "veg_leaf_green"),
    "grass_tuft_dry_a": ("micro", (0.5, 0.5, 0.35), None, "veg_grass_dry"),
    "grass_clump_a": ("micro", (0.6, 0.6, 0.3), None, "veg_grass_green"),
    "grass_tall_a": ("micro", (0.8, 0.8, 0.9), None, "veg_grass_green"),
    "reed_a": ("shrub", (1.4, 1.4, 2.4), None, "veg_reed"),
    "crop_wheat_a": ("micro", (1.0, 1.0, 0.8), None, "veg_crop_gold"),
    "crop_maize_a": ("micro", (0.9, 0.9, 2.1), None, "veg_crop_green"),
    "crop_clover_a": ("micro", (1.0, 1.0, 0.3), None, "veg_crop_green"),
    "tree_acacia_a": ("tree", (7.0, 7.0, 5.5), "cylinder", "veg_leaf_grey"),
    "tree_palm_date_a": ("tree", (6.5, 6.5, 10.0), "cylinder", "veg_palm"),
    "tree_broadleaf_a": ("tree", (9.0, 9.0, 8.5), "cylinder", "veg_leaf_green"),
    "tree_eucalyptus_a": ("tree", (6.0, 6.0, 15.0), "cylinder", "veg_leaf_grey"),
    "tree_street_a": ("tree", (5.5, 5.5, 6.5), "cylinder", "veg_leaf_green"),
    "seagrass_a": ("micro", (0.8, 0.8, 0.55), None, "veg_seagrass"),
    "seaweed_kelp_a": ("shrub", (1.0, 1.0, 1.8), None, "veg_seaweed"),
    # ---- urban props --------------------------------------------------------
    "prop_streetlight_a": ("prop", (2.4, 0.4, 9.0), "cylinder", "metal_painted"),
    "prop_traffic_light_a": ("prop", (3.6, 0.4, 5.6), "cylinder", "metal_painted"),
    "prop_bench_a": ("prop", (1.8, 0.6, 0.9), "box", "wood_weathered"),
    "prop_bin_a": ("prop", (0.5, 0.5, 0.95), "cylinder", "metal_painted"),
    "prop_bus_shelter_a": ("prop", (4.2, 1.6, 2.6), "box", "metal_painted"),
    "prop_bollard_a": ("prop", (0.25, 0.25, 0.9), "cylinder", "concrete_cast"),
    "prop_sign_a": ("prop", (0.9, 0.1, 2.8), "cylinder", "metal_painted"),
    "prop_utility_pole_a": ("prop", (2.2, 0.3, 9.5), "cylinder", "wood_weathered"),
    "prop_planter_a": ("prop", (1.4, 1.4, 0.7), "box", "concrete_cast"),
    "prop_hydrant_a": ("prop", (0.35, 0.35, 0.8), "cylinder", "metal_painted"),
    "prop_kiosk_a": ("prop", (3.0, 2.4, 2.8), "box", "metal_painted"),
    "prop_manhole_a": ("prop", (0.9, 0.9, 0.03), None, "metal_cast"),
    "prop_drain_a": ("prop", (1.0, 0.45, 0.03), None, "metal_cast"),
    "prop_speed_bump_a": ("prop", (3.4, 0.6, 0.08), None, "asphalt_road"),
    # ---- modern buildings (width, depth, height) ----------------------------
    "bld_res_low_a": ("building", (14.0, 12.0, 10.5), "box", "facade_plaster"),
    "bld_res_low_b": ("building", (18.0, 12.0, 13.6), "box", "facade_plaster"),
    "bld_res_mid_a": ("building", (22.0, 16.0, 22.9), "box", "facade_concrete"),
    "bld_res_mid_b": ("building", (26.0, 14.0, 29.1), "box", "facade_concrete"),
    "bld_res_high_a": ("building", (24.0, 24.0, 50.8), "box", "facade_concrete"),
    "bld_com_low_a": ("building", (30.0, 20.0, 9.0), "box", "facade_stone"),
    "bld_com_mid_a": ("building", (28.0, 22.0, 24.0), "box", "facade_stone"),
    "bld_office_a": ("building", (30.0, 30.0, 52.0), "box", "facade_glass"),
    "bld_office_b": ("building", (24.0, 36.0, 80.0), "box", "facade_glass"),
    "bld_admin_a": ("building", (40.0, 24.0, 20.0), "box", "facade_concrete"),
    "bld_parking_a": ("building", (36.0, 30.0, 12.6), "box", "concrete_cast"),
    # ---- historic coastal city modules --------------------------------------
    "hst_house_a": ("building", (9.0, 8.0, 7.2), "box", "stone_masonry"),
    "hst_house_b": ("building", (8.0, 10.0, 10.4), "box", "plaster_lime"),
    "hst_house_c": ("building", (11.0, 9.0, 10.8), "box", "plaster_weathered"),
    "hst_house_d": ("building", (7.0, 7.0, 7.4), "box", "stone_masonry"),
    "hst_shop_row_a": ("building", (16.0, 7.0, 4.6), "box", "stone_masonry"),
    "hst_khan_a": ("building", (26.0, 22.0, 8.5), "box", "stone_masonry"),
    "hst_tower_a": ("building", (7.0, 7.0, 16.0), "box", "stone_weathered"),
    "hst_gate_a": ("building", (14.0, 6.0, 11.0), "box", "stone_weathered"),
    "hst_wall_a": ("building", (20.0, 2.4, 8.0), "box", "stone_weathered"),
    "hst_arch_a": ("building", (5.0, 1.2, 5.2), None, "stone_masonry"),
    "hst_stairs_a": ("building", (6.0, 8.0, 3.2), None, "stone_paving"),
    "hst_quay_a": ("building", (20.0, 6.0, 3.0), "box", "stone_weathered"),
    "hst_fountain_a": ("prop", (3.6, 3.6, 2.2), "cylinder", "stone_masonry"),
    "hst_stall_a": ("prop", (3.0, 2.0, 2.6), "box", "wood_weathered"),
    "hst_dome_a": ("building", (12.0, 12.0, 12.5), "box", "plaster_lime"),
    # ---- airport kit ---------------------------------------------------------
    "apt_hangar_a": ("building", (40.0, 36.0, 14.0), "box", "metal_corrugated"),
    "apt_tower_a": ("building", (10.0, 10.0, 24.0), "box", "facade_concrete"),
    "apt_terminal_a": ("building", (60.0, 24.0, 9.0), "box", "facade_concrete"),
    "apt_fuel_tank_a": ("building", (8.0, 8.0, 6.0), "cylinder", "metal_painted"),
    "apt_revetment_a": ("building", (24.0, 20.0, 5.0), "box", "concrete_cast"),
    "apt_windsock_a": ("prop", (1.6, 0.3, 6.0), "cylinder", "metal_painted"),
    # ---- military base kit ---------------------------------------------------
    "mil_barracks_a": ("building", (30.0, 9.0, 4.5), "box", "plaster_weathered"),
    "mil_bunker_a": ("building", (12.0, 9.0, 3.0), "box", "concrete_cast"),
    "mil_watchtower_a": ("building", (4.0, 4.0, 10.0), "box", "wood_weathered"),
    "mil_sandbag_wall_a": ("prop", (6.0, 0.9, 1.2), "box", "fabric_sandbag"),
    "mil_tent_a": ("building", (8.0, 5.0, 3.0), "box", "fabric_canvas"),
    "mil_fence_a": ("prop", (10.0, 0.2, 2.6), "box", "metal_painted"),
    "mil_depot_a": ("building", (20.0, 12.0, 6.0), "box", "metal_corrugated"),
    "mil_berm_a": ("building", (12.0, 6.0, 3.0), "box", "sand_compacted"),
    # ---- port and harbour kit ------------------------------------------------
    "prt_warehouse_a": ("building", (48.0, 24.0, 10.0), "box", "metal_corrugated"),
    "prt_crane_a": ("building", (14.0, 10.0, 30.0), "box", "metal_painted"),
    "prt_bollard_a": ("prop", (0.6, 0.6, 0.7), "cylinder", "metal_cast"),
    "prt_container_a": ("prop", (12.2, 2.44, 2.6), "box", "metal_corrugated"),
    "prt_quay_a": ("building", (20.0, 8.0, 4.0), "box", "concrete_cast"),
    "prt_breakwater_a": ("rock", (9.0, 7.0, 3.5), "cylinder", "concrete_cast"),
    "prt_jetty_a": ("building", (30.0, 5.0, 3.5), "box", "wood_weathered"),
    "prt_boat_a": ("prop", (8.0, 2.6, 2.4), "box", "wood_painted"),
    # ---- industrial kit ------------------------------------------------------
    "ind_shed_a": ("building", (50.0, 30.0, 11.0), "box", "metal_corrugated"),
    "ind_tank_a": ("building", (12.0, 12.0, 10.0), "cylinder", "metal_painted"),
    "ind_silo_a": ("building", (6.0, 6.0, 18.0), "cylinder", "concrete_cast"),
    "ind_chimney_a": ("building", (3.4, 3.4, 40.0), "cylinder", "brick_fired"),
    "ind_piperack_a": ("prop", (20.0, 3.0, 5.0), "box", "metal_painted"),
    "ind_workshop_a": ("building", (24.0, 16.0, 7.0), "box", "brick_fired"),
    # ---- residential kit -----------------------------------------------------
    "res_house_rural_a": ("building", (10.0, 9.0, 3.6), "box", "mudbrick"),
    "res_house_rural_b": ("building", (12.0, 10.0, 6.8), "box", "mudbrick"),
    "res_villa_a": ("building", (14.0, 12.0, 7.4), "box", "facade_plaster"),
    # ---- infrastructure kit --------------------------------------------------
    "inf_pylon_a": ("prop", (8.0, 8.0, 24.0), "cylinder", "metal_painted"),
    "inf_water_tower_a": ("building", (8.0, 8.0, 22.0), "cylinder", "concrete_cast"),
    "inf_pump_house_a": ("building", (5.0, 4.0, 3.2), "box", "brick_fired"),
    "inf_transformer_a": ("prop", (3.0, 2.2, 2.4), "box", "metal_painted"),
    "inf_culvert_a": ("prop", (6.0, 12.0, 2.2), None, "concrete_cast"),
    "inf_bridge_a": ("building", (12.0, 9.0, 2.4), None, "concrete_cast"),
}


def spec(asset_id):
    category, size, collide, material = ASSETS[asset_id]
    return {"id": asset_id, "category": category, "size": size, "collide": collide, "material": material}


def ids(category=None, prefix=None):
    return [key for key, value in ASSETS.items()
            if (category is None or value[0] == category) and (prefix is None or key.startswith(prefix))]
