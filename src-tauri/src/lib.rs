#![allow(dead_code, unused_imports, private_interfaces)]

pub mod acid_tx_tests;
pub mod batch_void_tests;
mod arca;
mod arca_commands;
mod backup;
mod branding;
mod product_images;
mod catalog_mobile;
mod catalog_setup;
mod commands;
mod connectivity;
mod database;
mod db_maintenance;
mod db_manager;
mod db_path;
mod e2e;
mod export_customers;
mod export_products;
mod export_sales;
mod fiscal;
pub mod import_products;
mod lan_sync;
mod license;
mod license_commands;
mod mercadopago;
mod mercadopago_oauth;
mod mp_app_credentials;
mod open_browser;
mod payway_qr;
mod tiendanube;
mod tiendanube_match;
mod tiendanube_oauth;
mod tn_app_credentials;
mod product_search;
mod receipt;
mod settings_util;
mod spreadsheet;
mod sync_worker;
mod updates;
mod user_role_plus;
mod whatsapp_commands;
mod whatsapp_turnos;
mod workshop_sync;

use branding::{
    get_business_logo_path, pick_business_logo, remove_business_logo, save_business_logo,
};
use product_images::{
    get_product_image_abs_path, pick_product_image, pick_product_images, product_photo_stamps,
    remove_product_image, remove_product_photo_file, save_product_image, save_product_photo,
};
use catalog_setup::try_start_bundled_import;
use commands::{
    apply_catalog_setup_choice, check_database_health_cmd, close_cash_session_blind,
    count_catalog_products_cmd, count_recoverable_products_cmd, count_supermarket_products_cmd,
    deactivate_products_cmd, deactivate_all_products_cmd, fiscal_consultar_comprobante, fiscal_listar_documentos,
    fiscal_emitir_ajuste, fiscal_obtener_documento, fiscal_reintentar_fallidos, get_app_storage_info_cmd,
    get_catalog_import_status, get_catalog_wizard_state, get_connection_status,
    get_workshop_sync_status_cmd, import_products_from_csv, import_supermarket_catalog,
    list_supermarket_categories_cmd, log_audit_action, open_cash_session, pick_backup_folder,
    get_backup_root_path,
    pick_export_csv_path, pick_export_products_path, pick_export_sales_detail_path,
    pick_export_sales_path, pick_products_csv_file, pick_products_import_file, pick_supermarket_csv_file,
    pick_workshop_sync_folder, queue_fiscal_invoice, queue_workshop_export,
    reactivate_import_products_cmd, purge_inactive_import_products_cmd, read_text_file, remove_demo_catalog_cmd,
    remove_supermarket_catalog_cmd, repair_database_cmd, restore_database_cmd, run_backup_now,
    run_workshop_sync_now, set_workshop_sync_config, sync_products_fts_cmd, verify_user_pin,
};
use database::open_exclusive;
use db_path::init_db_path;
use e2e::{
    e2e_apply_gastro_preset, e2e_bulk_deactivate_products, e2e_bulk_update_products,
    e2e_ensure_baseline_template, e2e_get_setting, e2e_integrity_check,
    e2e_mark_catalog_setup_done, e2e_product_field_by_barcode, e2e_product_stock_by_barcode,
    e2e_reset_environment, e2e_seed_gastronomia, e2e_seed_products, e2e_seed_sales,
    e2e_set_billing, e2e_clear_billing, e2e_set_setting,
};
use license_commands::{
    license_activate, license_get_bi_auth, license_get_machine_id, license_get_status,
    license_recover_admin_pin, license_referral, license_refresh, license_skip_trial_offer,
    license_start_trial, menu_portal_orders, menu_portal_push, owner_portal_push, workshop_portal_push,
};
use mercadopago::{check_mp_order_status, create_mp_qr_order, get_mp_config_status};
use payway_qr::{
    check_payway_payment_status, create_payway_qr_order, get_payway_config_status,
    test_payway_connection,
};
use mercadopago_oauth::{
    connect_mp_oauth, disconnect_mp_oauth, repair_mp_store_and_pos,
    scan_startup_args_for_oauth_deep_link, try_handle_oauth_deep_link,
};
use mp_app_credentials::{
    register_install_resource_dir as register_mp_resource_dir, remove_legacy_mp_oauth_files,
};
use tn_app_credentials::{
    register_install_resource_dir as register_tn_resource_dir, remove_legacy_tn_oauth_files,
};
use tiendanube::{
    get_tn_config_status, set_tn_sync_stock, spawn_tiendanube_worker, tn_enqueue_stock_push,
    tn_enqueue_stock_push_many, tn_flush_stock, tn_import_products, tn_sync_orders,
};
use tiendanube_oauth::{
    connect_tn_oauth, disconnect_tn, save_tn_manual_credentials,
};
use receipt::{print_sale_receipt, test_printer_connection};
use settings_util::{read_setting_flag, read_setting_or};
use sync_worker::spawn_sync_worker;
use tauri::Manager;
use tauri_plugin_sql::{Migration, MigrationKind};
use whatsapp_turnos::spawn_whatsapp_turnos_worker;
use workshop_sync::spawn_workshop_sync_worker;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![
        Migration {
            version: 1,
            description: "create_initial_schema",
            sql: include_str!("../migrations/0001_init.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "create_sales_tables",
            sql: include_str!("../migrations/0002_sales.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "core_infra_stock_sync_audit_cash",
            sql: include_str!("../migrations/0003_core_infra.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 4,
            description: "customers_and_sale_void",
            sql: include_str!("../migrations/0004_customers.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 5,
            description: "brands_suppliers",
            sql: include_str!("../migrations/0005_brands_suppliers.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 6,
            description: "phase_a_cash_movements_fts",
            sql: include_str!("../migrations/0006_phase_a.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 7,
            description: "product_expiry",
            sql: include_str!("../migrations/0007_product_expiry.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 8,
            description: "catalog_source",
            sql: include_str!("../migrations/0008_catalog_source.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 9,
            description: "quotes",
            sql: include_str!("../migrations/0009_quotes.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 10,
            description: "appointments",
            sql: include_str!("../migrations/0010_appointments.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 11,
            description: "remitos_service_orders",
            sql: include_str!("../migrations/0011_remitos_service_orders.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 12,
            description: "vehicles_workflow",
            sql: include_str!("../migrations/0012_vehicles_workflow.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 13,
            description: "workshop_sync",
            sql: include_str!("../migrations/0013_workshop_sync.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 14,
            description: "sales_mp_payment_refs",
            sql: include_str!("../migrations/0014_sales_mp_payment.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 15,
            description: "fts_standalone_no_triggers",
            sql: include_str!("../migrations/0015_fts_standalone.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 16,
            description: "restore_default_pins",
            sql: include_str!("../migrations/0016_restore_default_pins.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 17,
            description: "fiscal_arca_extended",
            sql: include_str!("../migrations/0017_fiscal_arca.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 18,
            description: "workshop_resources",
            sql: include_str!("../migrations/0018_workshop_resources.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 19,
            description: "appointment_whatsapp",
            sql: include_str!("../migrations/0019_appointment_whatsapp.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 20,
            description: "appointment_notifications_seen",
            sql: include_str!("../migrations/0020_appointment_notifications_seen.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 21,
            description: "lan_sync",
            sql: include_str!("../migrations/0021_lan_sync.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 22,
            description: "lan_sync_local_id",
            sql: include_str!("../migrations/0022_lan_sync_local_id.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 23,
            description: "lan_sync_reliability",
            sql: include_str!("../migrations/0023_lan_sync_reliability.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 24,
            description: "production_hardening",
            sql: include_str!("../migrations/0024_production_hardening.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 25,
            description: "vehicle_inspections",
            sql: include_str!("../migrations/0025_vehicle_inspections.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 26,
            description: "phase0_lan_p0_p1",
            sql: include_str!("../migrations/0026_phase0_lan_p0_p1.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 27,
            description: "lan_sync_bootstrap",
            sql: include_str!("../migrations/0027_lan_sync_bootstrap.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 28,
            description: "lan_sync_snapshot",
            sql: include_str!("../migrations/0028_lan_sync_snapshot.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 29,
            description: "lan_sync_workshop",
            sql: include_str!("../migrations/0029_lan_sync_workshop.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 30,
            description: "lan_sync_users",
            sql: include_str!("../migrations/0030_lan_sync_users.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 31,
            description: "lan_workshop_lamport",
            sql: include_str!("../migrations/0031_lan_workshop_lamport.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 32,
            description: "sales_device",
            sql: include_str!("../migrations/0032_sales_device.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 33,
            description: "product_scale_plu",
            sql: include_str!("../migrations/0033_product_scale_plu.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 34,
            description: "sales_payway_refs",
            sql: include_str!("../migrations/0034_sales_payway_refs.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 35,
            description: "tiendanube_integration",
            sql: include_str!("../migrations/0035_tiendanube.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 36,
            description: "tn_variant_attrs",
            sql: include_str!("../migrations/0036_tn_variant_attrs.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 37,
            description: "product_images",
            sql: include_str!("../migrations/0037_product_images.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 38,
            description: "modifiers_daily_menu",
            sql: include_str!("../migrations/0038_modifiers_daily_menu.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 39,
            description: "sale_order_pickup",
            sql: include_str!("../migrations/0039_sale_order_pickup.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 40,
            description: "product_track_stock",
            sql: include_str!("../migrations/0040_product_track_stock.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 41,
            description: "lan_outbox_ops",
            sql: include_str!("../migrations/0041_lan_outbox_ops.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 42,
            description: "lan_workshop_item_sync",
            sql: include_str!("../migrations/0042_lan_workshop_item_sync.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 43,
            description: "variant_min_stock",
            sql: include_str!("../migrations/0043_variant_min_stock.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 44,
            description: "delivery_ops",
            sql: include_str!("../migrations/0044_delivery_ops.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 45,
            description: "user_cadete_phone",
            sql: include_str!("../migrations/0045_user_cadete.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 46,
            description: "show_on_menu",
            sql: include_str!("../migrations/0046_show_on_menu.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 47,
            description: "user_hide_stock",
            sql: include_str!("../migrations/0047_user_hide_stock.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 48,
            description: "product_recipes",
            sql: include_str!("../migrations/0048_product_recipes.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 49,
            description: "side_options",
            sql: include_str!("../migrations/0049_side_options.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 50,
            description: "catalog_mobile",
            sql: include_str!("../migrations/0050_catalog_mobile.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 51,
            description: "customer_profile",
            sql: include_str!("../migrations/0051_customer_profile.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 52,
            description: "service_booking",
            sql: include_str!("../migrations/0052_service_booking.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 53,
            description: "booking_profile",
            sql: include_str!("../migrations/0053_booking_profile.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 54,
            description: "appointment_visit_notes",
            sql: include_str!("../migrations/0054_appointment_visit_notes.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 55,
            description: "dental_chart",
            sql: include_str!("../migrations/0055_dental_chart.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 56,
            description: "barcode_lookup_indexes",
            sql: include_str!("../migrations/0056_barcode_lookup_indexes.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 57,
            description: "professional_commissions",
            sql: include_str!("../migrations/0057_professional_commissions.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 58,
            description: "supplier_accounts",
            sql: include_str!("../migrations/0058_supplier_accounts.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 59,
            description: "expenses",
            sql: include_str!("../migrations/0059_expenses.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 60,
            description: "treasury",
            sql: include_str!("../migrations/0060_treasury.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 61,
            description: "sale_items_product_index",
            sql: include_str!("../migrations/0061_sale_items_product_index.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 62,
            description: "sales_cash_session_index",
            sql: include_str!("../migrations/0062_sales_cash_session_index.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 63,
            description: "phone_store",
            sql: include_str!("../migrations/0063_phone_store.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 64,
            description: "product_photos",
            sql: include_str!("../migrations/0064_product_photos.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 65,
            description: "product_list_price",
            sql: include_str!("../migrations/0065_product_list_price.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 66,
            description: "dining_tables",
            sql: include_str!("../migrations/0066_dining_tables.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 67,
            description: "waiter_phones",
            sql: include_str!("../migrations/0067_waiter_phones.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 68,
            description: "product_qty_discounts",
            sql: include_str!("../migrations/0068_product_qty_discounts.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 69,
            description: "customer_ledger_audit",
            sql: include_str!("../migrations/0069_customer_ledger_audit.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 70,
            description: "customer_organization",
            sql: include_str!("../migrations/0070_customer_organization.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 71,
            description: "sale_installments",
            sql: include_str!("../migrations/0071_sale_installments.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 72,
            description: "sale_note",
            sql: include_str!("../migrations/0072_sale_note.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 73,
            description: "web_store_optin",
            sql: include_str!("../migrations/0073_web_store_optin.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 74,
            description: "kitchen_kds",
            sql: include_str!("../migrations/0074_kitchen_kds.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 75,
            description: "kitchen_pos",
            sql: include_str!("../migrations/0075_kitchen_pos.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 76,
            description: "table_floor_plan",
            sql: include_str!("../migrations/0076_table_floor_plan.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 77,
            description: "free_inactive_barcodes",
            sql: include_str!("../migrations/0077_free_inactive_barcodes.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 78,
            description: "bag_loose",
            sql: include_str!("../migrations/0078_bag_loose.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 79,
            description: "user_role_plus",
            sql: include_str!("../migrations/0079_user_role_plus.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 80,
            description: "waiter_commissions",
            sql: include_str!("../migrations/0080_waiter_commissions.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 81,
            description: "table_partial_pay",
            sql: include_str!("../migrations/0081_table_partial_pay.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 82,
            description: "arca_fiscal_catalog",
            sql: include_str!("../migrations/0082_arca_fiscal_catalog.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 83,
            description: "gimnasio_memberships",
            sql: include_str!("../migrations/0083_gimnasio_memberships.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 84,
            description: "gimnasio_check_ins",
            sql: include_str!("../migrations/0084_gimnasio_check_ins.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 85,
            description: "gimnasio_class_sessions",
            sql: include_str!("../migrations/0085_gimnasio_class_sessions.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 86,
            description: "sale_payments",
            sql: include_str!("../migrations/0086_sale_payments.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 87,
            description: "service_order_date",
            sql: include_str!("../migrations/0087_service_order_date.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 88,
            description: "vehicle_inspection_checklist",
            sql: include_str!("../migrations/0088_vehicle_inspection_checklist.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 89,
            description: "vehicle_share_code",
            sql: include_str!("../migrations/0089_vehicle_share_code.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 90,
            description: "product_warranty",
            sql: include_str!("../migrations/0090_product_warranty.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 91,
            description: "lan_inspection_checklist",
            sql: include_str!("../migrations/0091_lan_inspection_checklist.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 92,
            description: "fiscal_doc_and_checks",
            sql: include_str!("../migrations/0092_fiscal_doc_and_checks.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 93,
            description: "transfer_account",
            sql: include_str!("../migrations/0093_transfer_account.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 94,
            description: "acopio",
            sql: include_str!("../migrations/0094_acopio.sql"),
            kind: MigrationKind::Up,
        },
    ];

    tauri::Builder::default()
        .manage(arca::auth::shared_token_cache())
        .plugin(tauri_plugin_single_instance::init(|_app, argv, _cwd| {
            for arg in argv {
                if arg.contains("gestioncomercios://") {
                    try_handle_oauth_deep_link(&arg);
                }
            }
        }))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:gestion.db", migrations)
                .build(),
        )
        .setup(|app| {
            init_db_path(app.handle())?;
            // Antes del plugin SQL: ampliar CHECK de users para Cajero Plus (fuera de tx).
            if let Err(e) = user_role_plus::ensure_user_role_plus_migration() {
                eprintln!("[user_role_plus] {e}");
            }
            if let Ok(dir) = app.path().resource_dir() {
                register_mp_resource_dir(dir.clone());
                register_tn_resource_dir(dir);
            }
            remove_legacy_mp_oauth_files();
            remove_legacy_tn_oauth_files();
            if let Ok(conn) = open_exclusive() {
                if read_setting_flag(&conn, "mp_oauth_connected")
                    && read_setting_or(&conn, "mp_external_pos_id", "")
                        .trim()
                        .is_empty()
                {
                    let _ = repair_mp_store_and_pos(&conn);
                }
            }
            scan_startup_args_for_oauth_deep_link();
            #[cfg(desktop)]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                app.deep_link().on_open_url(|event| {
                    for url in event.urls() {
                        try_handle_oauth_deep_link(url.as_ref());
                    }
                });
            }
            try_start_bundled_import(app.handle());
            // Carpeta durable de backups (C:\WalQo\backup o la configurada) + subdirs
            if let Ok(conn) = open_exclusive() {
                if let Err(e) = crate::backup::ensure_durable_backup_root(&conn) {
                    eprintln!("[backup] no se pudo preparar carpeta: {e}");
                }
            }
            spawn_sync_worker(30);
            spawn_workshop_sync_worker(120);
            spawn_whatsapp_turnos_worker(120);
            spawn_tiendanube_worker(8);
            catalog_mobile::spawn_catalog_mobile_worker(15);
            lan_sync::engine::try_autostart();
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_connection_status,
            queue_fiscal_invoice,
            fiscal_obtener_documento,
            fiscal_consultar_comprobante,
            fiscal_listar_documentos,
            fiscal_reintentar_fallidos,
            fiscal_emitir_ajuste,
            run_backup_now,
            log_audit_action,
            open_cash_session,
            close_cash_session_blind,
            verify_user_pin,
            pick_products_csv_file,
            pick_products_import_file,
            read_text_file,
            pick_export_products_path,
            pick_export_sales_path,
            pick_export_sales_detail_path,
            pick_export_csv_path,
            commands::write_csv_export,
            export_products::export_products_csv,
            export_sales::export_sales_csv,
            export_sales::export_sales_detail_csv,
            export_customers::export_customers_csv,
            import_products_from_csv,
            import_supermarket_catalog,
            get_catalog_import_status,
            get_catalog_wizard_state,
            list_supermarket_categories_cmd,
            apply_catalog_setup_choice,
            remove_demo_catalog_cmd,
            remove_supermarket_catalog_cmd,
            count_supermarket_products_cmd,
            pick_supermarket_csv_file,
            check_database_health_cmd,
            repair_database_cmd,
            restore_database_cmd,
            count_catalog_products_cmd,
            count_recoverable_products_cmd,
            reactivate_import_products_cmd,
            purge_inactive_import_products_cmd,
            deactivate_products_cmd,
            deactivate_all_products_cmd,
            sync_products_fts_cmd,
            get_app_storage_info_cmd,
            pick_business_logo,
            save_business_logo,
            get_business_logo_path,
            remove_business_logo,
            pick_product_image,
            save_product_image,
            get_product_image_abs_path,
            remove_product_image,
            pick_product_images,
            save_product_photo,
            remove_product_photo_file,
            product_photo_stamps,
            get_workshop_sync_status_cmd,
            set_workshop_sync_config,
            pick_workshop_sync_folder,
            pick_backup_folder,
            get_backup_root_path,
            queue_workshop_export,
            run_workshop_sync_now,
            create_mp_qr_order,
            check_mp_order_status,
            get_mp_config_status,
            connect_mp_oauth,
            disconnect_mp_oauth,
            get_tn_config_status,
            set_tn_sync_stock,
            connect_tn_oauth,
            disconnect_tn,
            save_tn_manual_credentials,
            tn_import_products,
            tn_sync_orders,
            tn_flush_stock,
            tn_enqueue_stock_push,
            tn_enqueue_stock_push_many,
            catalog_mobile::catalog_mobile_get_status,
            catalog_mobile::catalog_mobile_pair,
            catalog_mobile::catalog_mobile_revoke,
            catalog_mobile::catalog_mobile_set_slug,
            catalog_mobile::catalog_mobile_sync_now,
            catalog_mobile::catalog_mobile_take_phone_sales,
            catalog_mobile::catalog_mobile_mark_phone_sale,
            catalog_mobile::catalog_mobile_finish_phone_sale,
            catalog_mobile::catalog_mobile_take_workshop_ops,
            catalog_mobile::catalog_mobile_mark_workshop_op,
            catalog_mobile::catalog_mobile_finish_workshop_op,
            catalog_mobile::catalog_mobile_take_bookings,
            catalog_mobile::catalog_mobile_take_booking_status_ops,
            catalog_mobile::catalog_mobile_mark_booking,
            catalog_mobile::catalog_mobile_finish_booking,
            catalog_mobile::catalog_mobile_finish_booking_status_op,
            create_payway_qr_order,
            check_payway_payment_status,
            get_payway_config_status,
            test_payway_connection,
            print_sale_receipt,
            test_printer_connection,
            license_get_status,
            license_get_bi_auth,
            license_get_machine_id,
            license_activate,
            license_refresh,
            updates::update_check,
            updates::update_install,
            license_recover_admin_pin,
            license_referral,
            license_start_trial,
            license_skip_trial_offer,
            owner_portal_push,
            menu_portal_push,
            menu_portal_orders,
            workshop_portal_push,
            e2e_integrity_check,
            e2e_ensure_baseline_template,
            e2e_reset_environment,
            e2e_seed_products,
            e2e_bulk_update_products,
            e2e_bulk_deactivate_products,
            e2e_seed_sales,
            e2e_mark_catalog_setup_done,
            e2e_set_billing,
            e2e_clear_billing,
            e2e_seed_gastronomia,
            e2e_apply_gastro_preset,
            e2e_get_setting,
            e2e_set_setting,
            e2e_product_stock_by_barcode,
            e2e_product_field_by_barcode,
            arca_commands::arca_obtener_configuracion,
            arca_commands::arca_guardar_configuracion,
            arca_commands::arca_pick_pem_file,
            arca_commands::arca_generar_pedido_certificado,
            arca_commands::arca_probar_conexion,
            arca_commands::arca_validar_instalacion,
            arca_commands::arca_obtener_estado,
            arca_commands::arca_renovar_token,
            arca_commands::arca_consultar_ultimo_comprobante,
            arca_commands::arca_set_simulacion,
            whatsapp_commands::whatsapp_turnos_get_config,
            whatsapp_commands::whatsapp_turnos_save_config,
            whatsapp_commands::whatsapp_turnos_register,
            whatsapp_commands::whatsapp_turnos_zernio_start,
            whatsapp_commands::whatsapp_turnos_zernio_refresh,
            whatsapp_commands::whatsapp_turnos_send_test,
            whatsapp_commands::whatsapp_turnos_get_status,
            whatsapp_commands::whatsapp_turnos_sync_now,
            whatsapp_commands::open_whatsapp_link,
            whatsapp_commands::open_https_link,
            lan_sync::lan_sync_get_status,
            lan_sync::lan_sync_save_config,
            lan_sync::lan_sync_start_server,
            lan_sync::lan_sync_stop_server,
            lan_sync::lan_sync_connect,
            lan_sync::lan_sync_regenerate_device_id,
            lan_sync::lan_sync_disconnect,
            lan_sync::lan_sync_discover,
            lan_sync::lan_sync_test_connection,
            lan_sync::lan_sync_pull_catchup,
            lan_sync::lan_sync_list_logs,
            lan_sync::lan_sync_pending_count,
            lan_sync::lan_sync_list_conflicts,
            lan_sync::lan_sync_conflict_count,
            lan_sync::lan_sync_resolve_conflict,
            lan_sync::lan_sync_discard_all_conflicts,
            lan_sync::lan_sync_get_device_code,
            lan_sync::lan_sync_bootstrap_preview,
            lan_sync::lan_sync_bootstrap_status,
            lan_sync::lan_sync_bootstrap_export,
            lan_sync::lan_sync_bootstrap_import,
            lan_sync::lan_sync_bootstrap_contribute,
            lan_sync::lan_sync_bootstrap_run_client,
            lan_sync::lan_sync_bootstrap_complete,
            lan_sync::lan_sync_deferred_count,
            lan_sync::lan_sync_snapshot_preview,
            lan_sync::lan_sync_snapshot_status,
            lan_sync::lan_sync_snapshot_generate,
            lan_sync::lan_sync_snapshot_fetch_manifest,
            lan_sync::lan_sync_snapshot_import,
            lan_sync::lan_sync_snapshot_cancel,
            lan_sync::lan_sync_clear_catalog_outbox,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
