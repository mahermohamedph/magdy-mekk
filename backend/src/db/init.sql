-- Create all tables manually

-- Roles table
CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role_id INTEGER NOT NULL REFERENCES roles(id),
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT
);

-- Employees table
CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    user_id INTEGER REFERENCES users(id),
    national_id TEXT,
    hire_date TEXT,
    department TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Permissions table
CREATE TABLE IF NOT EXISTS permissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    module TEXT NOT NULL,
    action TEXT NOT NULL,
    description TEXT
);

-- Role Permissions table
CREATE TABLE IF NOT EXISTS role_permissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE
);

-- Customers table
CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    phone1 TEXT NOT NULL,
    phone2 TEXT,
    email TEXT,
    address TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT
);

-- Partners table
CREATE TABLE IF NOT EXISTS partners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_code TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL,
    name TEXT NOT NULL,
    phones TEXT,
    commission_type TEXT NOT NULL,
    commission_value REAL NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT
);

-- Suppliers table
CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    partner_id INTEGER NOT NULL REFERENCES partners(id),
    category TEXT NOT NULL,
    contact TEXT,
    terms TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Hotels table
CREATE TABLE IF NOT EXISTS hotels (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    stars INTEGER,
    supplier_partner_id INTEGER REFERENCES partners(id),
    address TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Buses table
CREATE TABLE IF NOT EXISTS buses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bus_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    plate_no TEXT,
    capacity INTEGER NOT NULL,
    default_price_per_seat REAL NOT NULL DEFAULT 0,
    owner_partner_id INTEGER REFERENCES partners(id),
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Bus Trips table
CREATE TABLE IF NOT EXISTS bus_trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bus_id INTEGER NOT NULL REFERENCES buses(id),
    route_from TEXT NOT NULL,
    route_to TEXT NOT NULL,
    trip_date TEXT NOT NULL,
    departure_time TEXT,
    arrival_time TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Packages table
CREATE TABLE IF NOT EXISTS packages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    package_code TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    city TEXT NOT NULL,
    nights INTEGER NOT NULL,
    base_price_per_person REAL NOT NULL,
    hotel_id INTEGER REFERENCES hotels(id),
    includes TEXT,
    excludes TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT
);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_code TEXT NOT NULL UNIQUE,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    customer_code TEXT NOT NULL,
    employee_id INTEGER NOT NULL REFERENCES users(id),
    partner_id INTEGER REFERENCES partners(id),
    package_id INTEGER REFERENCES packages(id),
    trip_date TEXT NOT NULL,
    location TEXT NOT NULL,
    hotel_id INTEGER REFERENCES hotels(id),
    nights INTEGER NOT NULL,
    adults_count INTEGER NOT NULL,
    children_count INTEGER NOT NULL DEFAULT 0,
    base_price_pp REAL NOT NULL,
    child_price REAL NOT NULL DEFAULT 0,
    base_bus_seats INTEGER NOT NULL DEFAULT 0,
    base_bus_seat_price REAL NOT NULL DEFAULT 0,
    extra_bus_seats INTEGER NOT NULL DEFAULT 0,
    extra_bus_seat_price REAL NOT NULL DEFAULT 0,
    rooms_count INTEGER NOT NULL,
    total_price REAL NOT NULL,
    paid_amount REAL NOT NULL DEFAULT 0,
    remaining_amount REAL NOT NULL,
    discount_amount REAL NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL,
    bus_collection REAL NOT NULL DEFAULT 0,
    expenses_total REAL NOT NULL DEFAULT 0,
    expenses_details TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT
);

-- Booking Items table
CREATE TABLE IF NOT EXISTS booking_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    item_type TEXT NOT NULL,
    description TEXT,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    amount REAL NOT NULL,
    method TEXT NOT NULL,
    date TEXT NOT NULL,
    reference TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Expenses table
CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER REFERENCES bookings(id),
    category TEXT NOT NULL,
    amount REAL NOT NULL,
    date TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Petty Cash table
CREATE TABLE IF NOT EXISTS petty_cash (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    txn_code TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL,
    amount REAL NOT NULL,
    date TEXT NOT NULL,
    reference TEXT,
    notes TEXT,
    employee_id INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Commissions table
CREATE TABLE IF NOT EXISTS commissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    booking_id INTEGER NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
    partner_id INTEGER NOT NULL REFERENCES partners(id),
    mode TEXT NOT NULL,
    basis TEXT NOT NULL,
    rate REAL NOT NULL,
    amount REAL NOT NULL,
    is_settled INTEGER NOT NULL DEFAULT 0,
    settled_date TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Visas table
CREATE TABLE IF NOT EXISTS visas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    type TEXT NOT NULL,
    passport_no TEXT NOT NULL,
    issue_date TEXT,
    expiry_date TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    read INTEGER NOT NULL DEFAULT 0,
    user_id INTEGER REFERENCES users(id),
    related_booking_id INTEGER REFERENCES bookings(id),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Tasks table
CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    due_date TEXT,
    assigned_to INTEGER REFERENCES users(id),
    related_booking_id INTEGER REFERENCES bookings(id),
    status TEXT NOT NULL DEFAULT 'pending',
    priority TEXT NOT NULL DEFAULT 'medium',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT
);

-- Settings table
CREATE TABLE IF NOT EXISTS settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT NOT NULL UNIQUE,
    value TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);



- -   W h a t s A p p   S e s s i o n   T a b l e  
 C R E A T E   T A B L E   I F   N O T   E X I S T S   w h a t s a p p _ s e s s i o n   (  
     i d   I N T E G E R   P R I M A R Y   K E Y   A U T O I N C R E M E N T ,  
     s e s s i o n _ d a t a   T E X T ,  
     q r _ c o d e   T E X T ,  
     i s _ c o n n e c t e d   I N T E G E R   N O T   N U L L   D E F A U L T   0 ,  
     p h o n e _ n u m b e r   T E X T ,  
     c o n n e c t e d _ a t   T E X T ,  
     l a s t _ a c t i v i t y   T E X T ,  
     c r e a t e d _ a t   T E X T   N O T   N U L L   D E F A U L T   C U R R E N T _ T I M E S T A M P ,  
     u p d a t e d _ a t   T E X T  
 ) ;  
  
 - -   W h a t s A p p   M e s s a g e s   L o g   T a b l e  
 C R E A T E   T A B L E   I F   N O T   E X I S T S   w h a t s a p p _ m e s s a g e s   (  
     i d   I N T E G E R   P R I M A R Y   K E Y   A U T O I N C R E M E N T ,  
     t o   T E X T   N O T   N U L L ,  
     m e s s a g e   T E X T   N O T   N U L L ,  
     t y p e   T E X T   N O T   N U L L   D E F A U L T   ' t e x t ' ,  
     s t a t u s   T E X T   N O T   N U L L   D E F A U L T   ' p e n d i n g ' ,  
     r e l a t e d _ t y p e   T E X T ,  
     r e l a t e d _ i d   I N T E G E R ,  
     s e n t _ a t   T E X T ,  
     d e l i v e r e d _ a t   T E X T ,  
     e r r o r   T E X T ,  
     c r e a t e d _ a t   T E X T   N O T   N U L L   D E F A U L T   C U R R E N T _ T I M E S T A M P  
 ) ;  
  
 - -   C r e a t e   i n d e x e s  
 C R E A T E   I N D E X   I F   N O T   E X I S T S   i d x _ w h a t s a p p _ m e s s a g e s _ s t a t u s   O N   w h a t s a p p _ m e s s a g e s ( s t a t u s ) ;  
 C R E A T E   I N D E X   I F   N O T   E X I S T S   i d x _ w h a t s a p p _ m e s s a g e s _ r e l a t e d   O N   w h a t s a p p _ m e s s a g e s ( r e l a t e d _ t y p e ,   r e l a t e d _ i d ) ;  
 C R E A T E   I N D E X   I F   N O T   E X I S T S   i d x _ w h a t s a p p _ m e s s a g e s _ c r e a t e d _ a t   O N   w h a t s a p p _ m e s s a g e s ( c r e a t e d _ a t ) ;  
  
 