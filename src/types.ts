export type Rubro =
  | "general"
  | "kiosco"
  | "supermercado"
  | "ropa"
  | "ferreteria"
  | "petshop"
  | "farmacia"
  | "panaderia"
  | "gastronomia"
  | "verduleria"
  | "libreria"
  | "electronica"
  | "taller"
  | "estetica"
  | "clinica"
  | "gimnasio";

export interface Category {
  id: number;
  name: string;
  created_at: string;
  /** Estación KDS por defecto para productos de esta categoría. */
  kitchen_station_id?: number | null;
}

export interface Brand {
  id: number;
  name: string;
  created_at: string;
}

export interface Supplier {
  id: number;
  name: string;
  phone: string | null;
  notes: string | null;
  created_at: string;
}

export interface Product {
  id: number;
  sku: string | null;
  barcode: string | null;
  name: string;
  description: string | null;
  category_id: number | null;
  cost: number;
  price: number;
  stock: number;
  min_stock: number;
  unit: string;
  tax_rate: number;
  has_variants: number;
  active: number;
  created_at: string;
  updated_at: string;
  brand_id?: number | null;
  supplier_id?: number | null;
  category_name?: string | null;
  brand_name?: string | null;
  supplier_name?: string | null;
  expires_at?: string | null;
  track_batches?: number;
  /** PLU en balanza (Kretz, etc.) — mismo número que en la balanza. */
  scale_plu?: string | null;
  /** Nombre de archivo en app_data/product_images (ej. 12.jpg). */
  image_path?: string | null;
  /** 1 = combo/kit: al vender descuenta componentes. */
  is_kit?: number;
  /** 1 = destacar como menú del día en el POS. */
  is_daily_menu?: number;
  /** 1 = restar stock al vender; 0 = elaborado al momento (no mueve stock). */
  track_stock?: number;
  /** 1 = aparece en la carta web pública (walqo.pro/carta). */
  show_on_menu?: number;
  /** Tipificación gastronómica (otros rubros: standard). */
  product_kind?: "standard" | "ingredient" | "prepared" | "kit";
  /** Solo prepared: batch = producir stock; on_demand = descontar insumos al vender. */
  prepare_mode?: "batch" | "on_demand" | null;
  /** JSON opcional de disponibilidad del menú del día. */
  menu_schedule?: string | null;
  /** Minutos del turno. Vacío: el local usa 60 min cada 30. */
  duration_min?: number | null;
  /** 1 = se vende por unidad con IMEI o número de serie. */
  serialized?: number;
  /** Precio en dólares: en pesos sale con la cotización guardada. */
  price_usd?: number | null;
  warranty_months_new?: number | null;
  warranty_months_used?: number | null;
  /** Garantía del repuesto/producto en meses (taller y ventas generales). */
  warranty_months?: number | null;
  /** Precio de lista (antes) en pesos: la tienda web lo muestra tachado si es mayor al de venta. */
  list_price?: number | null;
  /** Igual, en dólares, para los productos con precio en US$. */
  list_price_usd?: number | null;
  /** Escalones de descuento por cantidad (JSON). Ver `lib/qtyDiscount`. */
  qty_discounts?: string | null;
  /** Estación de cocina (KDS). NULL = estación por defecto («Cocina»). */
  kitchen_station_id?: number | null;
  /** 1 = también se vende suelto (bolsa cerrada + kg abiertos). */
  sell_loose?: number;
  /** Precio por kg cuando se vende suelto. */
  loose_price_per_kg?: number | null;
  /** Kilos de una bolsa cerrada (obligatorio si sell_loose). */
  bag_kg?: number | null;
  /** Kilos que quedan de la bolsa abierta. */
  open_bag_kg?: number;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  attributes: Record<string, string>;
  sku: string | null;
  barcode: string | null;
  price: number | null;
  stock: number;
  min_stock: number;
}

/** Variante en edición (antes de guardarse). */
export interface VariantDraft {
  id?: number;
  attributes: Record<string, string>;
  sku: string;
  barcode: string;
  price: number | "";
  stock: number;
  min_stock: number;
}

export interface Customer {
  id: number;
  name: string;
  phone: string | null;
  document: string | null;
  email: string | null;
  address: string | null;
  birth_date: string | null;
  insurance: string | null;
  gender: string | null;
  affiliate_number: string | null;
  /** Organismo o empresa (ej. «Municipalidad de X»), para agrupar el detalle de fiado. */
  organization: string | null;
  /** Condición IVA receptor ARCA (1 RI, 4 Exento, 5 CF, 6 Monotributo). null = CF. */
  iva_condition: number | null;
  credit_limit: number;
  balance: number;
  /** Última fecha en que el saldo estuvo en 0 o cerca de 0 (calculado al listar). */
  last_zero_at?: string | null;
  /** Último cobro de cuenta corriente no anulado (calculado al listar). */
  last_payment_at?: string | null;
  notes: string | null;
  active: number;
  created_at: string;
}

export interface CustomerInput {
  name: string;
  phone?: string;
  document?: string;
  email?: string;
  address?: string;
  birth_date?: string;
  insurance?: string;
  gender?: string;
  affiliate_number?: string;
  organization?: string;
  /** Condición IVA receptor ARCA; null/omitido = consumidor final. */
  iva_condition?: number | null;
  credit_limit: number;
  notes?: string;
  /** Solo al crear: deuda que ya tenía afuera del sistema. */
  initial_debt?: number;
}

export interface Vehicle {
  id: number;
  customer_id: number | null;
  customer_name?: string | null;
  plate: string;
  kind: string | null;
  brand: string | null;
  model: string | null;
  year: number | null;
  odometer_km: number | null;
  notes: string | null;
  share_code?: string | null;
  active: number;
  created_at: string;
  updated_at: string;
}

export interface VehicleInput {
  customer_id: number | null;
  plate: string;
  kind?: string | null;
  brand?: string | null;
  model?: string | null;
  year?: number | null;
  odometer_km?: number | null;
  notes?: string | null;
}

/** Peritaje de ingreso: estado del vehículo antes de entrar al taller. */
export interface VehicleInspection {
  id: number;
  inspection_number: string;
  vehicle_id: number;
  customer_id: number | null;
  customer_name?: string | null;
  vehicle_plate?: string | null;
  vehicle_brand?: string | null;
  vehicle_model?: string | null;
  vehicle_year?: number | null;
  odometer_km: number | null;
  fuel_level: string | null;
  exterior_condition: string | null;
  interior_condition: string | null;
  belongings: string | null;
  customer_reported: string | null;
  notes: string | null;
  received_by: string | null;
  service_order_id: number | null;
  /** JSON de checklist estructurado (tablet / app celular). */
  checklist_json: string | null;
  created_at: string;
  updated_at: string;
}

export interface VehicleInspectionInput {
  vehicle_id: number;
  customer_id?: number | null;
  odometer_km?: number | null;
  fuel_level?: string | null;
  exterior_condition?: string | null;
  interior_condition?: string | null;
  belongings?: string | null;
  customer_reported?: string | null;
  notes?: string | null;
  received_by?: string | null;
  service_order_id?: number | null;
  checklist_json?: string | null;
}

export interface CustomerPayment {
  id: number;
  customer_id: number;
  amount: number;
  payment_method: string;
  notes: string | null;
  user_id: number | null;
  created_at: string;
  user_name?: string | null;
  /** Si se anuló: cuándo, quién y por qué. */
  voided_at?: string | null;
  voided_by?: string | null;
  void_reason?: string | null;
}

/** Movimiento de cuenta corriente: positivo suma deuda, negativo la baja. No se edita ni se borra. */
export interface CustomerLedgerEntry {
  id: number;
  delta: number;
  /** fiado, payment, payment_void, adjust_down, opening_balance, price_adjust, legacy_seed */
  reason: string | null;
  /** PC donde se anotó (para unir un cobro con su anulación). */
  device_id?: string | null;
  reference_type: string | null;
  reference_id: number | null;
  created_at: string;
  payment_method: string | null;
  user_name: string | null;
  notes: string | null;
  /** 1 si se registró en esta PC: reference_id es un id local (venta, cobro). */
  is_local: number;
  /** Nombre del producto en los ajustes de precio (solo vale si is_local). */
  reference_label?: string | null;
}

export interface Sale {
  id: number;
  subtotal: number;
  discount_pct: number;
  total: number;
  payment_method: string;
  /** Cuotas con crédito (1, 3 o 6); null en otros medios. */
  installments?: number | null;
  /** Detalle libre (quién retiró, para qué…). */
  note?: string | null;
  paid: number | null;
  change_due: number | null;
  created_at: string;
  voided?: number;
  customer_id?: number | null;
  customer_name?: string | null;
  user_id?: number | null;
  seller_name?: string | null;
  mp_order_id?: string | null;
  mp_payment_id?: string | null;
  payway_payment_id?: string | null;
  payway_intention_id?: string | null;
  doc_number?: string | null;
  device_code?: string | null;
  device_name?: string | null;
  /** counter | takeaway | delivery */
  order_type?: string | null;
  pickup_name?: string | null;
  pickup_phone?: string | null;
  order_ready_at?: string | null;
  delivery_address?: string | null;
  delivery_rider?: string | null;
  delivery_rider_phone?: string | null;
  delivery_dispatched_at?: string | null;
  /** Si la venta cerró una mesa (join a table_orders). */
  table_number?: number | null;
  table_name?: string | null;
  table_zone?: string | null;
  table_guests?: number | null;
  table_waiter_name?: string | null;
  /** 1 si parte de la venta quedó en el local y todavía no se despachó. */
  acopio?: number | null;
}

export type QuoteStatus = "draft" | "sent" | "approved" | "rejected" | "converted";

export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "no_show";

export type DeliveryNoteStatus = "draft" | "issued" | "cancelled";

export interface DeliveryNote {
  id: number;
  note_number: string;
  customer_id: number | null;
  customer_name?: string | null;
  destination: string | null;
  status: DeliveryNoteStatus;
  notes: string | null;
  issued_at: string | null;
  stock_applied: number;
  user_id: number | null;
  seller_name?: string | null;
  item_count?: number;
  created_at: string;
  updated_at: string;
}

export interface DeliveryNoteItem {
  id: number;
  note_id: number;
  product_id: number | null;
  name: string;
  qty: number;
  sort_order: number;
  sync_id?: string | null;
}

export type ServiceOrderStatus =
  | "pending"
  | "in_progress"
  | "waiting_parts"
  | "ready"
  | "delivered"
  | "cancelled";

export interface ServiceOrder {
  id: number;
  order_number: string;
  customer_id: number | null;
  customer_name?: string | null;
  title: string;
  subject_notes: string | null;
  status: ServiceOrderStatus;
  subtotal: number;
  discount_pct: number;
  total: number;
  notes: string | null;
  quote_id: number | null;
  appointment_id: number | null;
  vehicle_id: number | null;
  vehicle_plate?: string | null;
  vehicle_brand?: string | null;
  vehicle_model?: string | null;
  vehicle_share_code?: string | null;
  odometer_km: number | null;
  /** Día del trabajo (YYYY-MM-DD). Visible en listado, ficha e impresión. */
  service_date: string | null;
  sale_id: number | null;
  stock_applied: number;
  user_id: number | null;
  seller_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceOrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  variant_id: number | null;
  name: string;
  qty: number;
  unit_price: number;
  discount_pct: number;
  line_total: number;
  is_labor: number;
  sort_order: number;
  sync_id?: string | null;
  /** Snapshot al guardar la OT (meses). */
  warranty_months?: number | null;
}

export interface WorkshopResource {
  id: number;
  name: string;
  notes: string | null;
  active: number;
  sort_order: number;
  commission_service_pct: number;
  commission_product_pct: number;
  created_at: string;
  updated_at: string;
}

export interface WorkshopResourceInput {
  name: string;
  notes?: string | null;
  sort_order?: number;
  commission_service_pct?: number;
  commission_product_pct?: number;
}

export interface Appointment {
  id: number;
  customer_id: number | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  title: string;
  resource_id: number | null;
  resource_name: string | null;
  subject_notes: string | null;
  status: AppointmentStatus;
  starts_at: string;
  ends_at: string;
  notes: string | null;
  vehicle_id: number | null;
  vehicle_plate?: string | null;
  vehicle_brand?: string | null;
  vehicle_model?: string | null;
  user_id: number | null;
  seller_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Quote {
  id: number;
  quote_number: string;
  customer_id: number | null;
  customer_name?: string | null;
  status: QuoteStatus;
  subtotal: number;
  discount_pct: number;
  total: number;
  notes: string | null;
  valid_until: string | null;
  appointment_id: number | null;
  vehicle_id: number | null;
  vehicle_plate?: string | null;
  vehicle_brand?: string | null;
  vehicle_model?: string | null;
  sale_id: number | null;
  user_id: number | null;
  seller_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuoteItem {
  id: number;
  quote_id: number;
  product_id: number | null;
  variant_id: number | null;
  name: string;
  qty: number;
  unit_price: number;
  discount_pct: number;
  line_total: number;
  sort_order: number;
  sync_id?: string | null;
}

export interface SaleItem {
  id: number;
  sale_id: number;
  product_id: number | null;
  variant_id: number | null;
  name: string;
  qty: number;
  unit_price: number;
  discount_pct: number;
  line_total: number;
  stock_qty?: number | null;
  /** 'bag' | 'loose' si el producto vende bolsa/suelto. */
  sale_mode?: string | null;
  bags_opened?: number | null;
  /** Snapshot al vender (meses). */
  warranty_months?: number | null;
}

export interface ProductInput {
  sku?: string | null;
  barcode?: string | null;
  name: string;
  description?: string | null;
  category_id?: number | null;
  brand_id?: number | null;
  supplier_id?: number | null;
  cost: number;
  price: number;
  stock: number;
  min_stock: number;
  unit: string;
  tax_rate: number;
  expires_at?: string | null;
  track_batches?: boolean;
  scale_plu?: string | null;
  image_path?: string | null;
  is_kit?: boolean;
  is_daily_menu?: boolean;
  /** false = no resta stock (plato / servicio al momento). Default true. */
  track_stock?: boolean;
  /** false = ocultar en carta web. Default true. */
  show_on_menu?: boolean;
  product_kind?: "standard" | "ingredient" | "prepared" | "kit";
  prepare_mode?: "batch" | "on_demand" | null;
  menu_schedule?: string | null;
  /** Minutos del turno de este servicio. 0 o vacío: duración general del local. */
  duration_min?: number | null;
  /** Estación KDS; NULL = por defecto. */
  kitchen_station_id?: number | null;
  /** Garantía del producto en meses (0 o vacío = sin garantía). */
  warranty_months?: number | null;
}

/** Funciones/módulos que se pueden prender o apagar por rubro. */
export interface FeatureFlags {
  pos: boolean;
  products: boolean;
  stock: boolean;
  customers: boolean;
  reports: boolean;
  invoicing: boolean;
}

/** Campos opcionales de producto que se muestran según el rubro. */
export interface ProductFields {
  barcode: boolean;
  sku: boolean;
  category: boolean;
  variants: boolean;
  unitMeasure: boolean;
  /** Fecha de vencimiento en ficha de producto. */
  expiry: boolean;
  /** Lotes (product_batches) + control FIFO. */
  batches: boolean;
  /** PLU de balanza (super / verdulería). */
  scalePlu: boolean;
}
