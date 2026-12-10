# CourierFlow — Courier Management System

A complete full-stack **Courier Management System** built for a third-year B.Tech CSE DBMS subject project using **React.js, Vite, Tailwind CSS, Node.js, Express.js, and MySQL (`mysql2`)**.

## Technology Stack
- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide React, Axios
- **Backend**: Node.js, Express.js, `mysql2/promise`, JWT (`jsonwebtoken`), `bcryptjs`
- **Database**: MySQL 8.0 (`courier_management_db`) — 11 normalized 3NF tables, views, triggers, stored functions, stored procedures, ACID transactions, and indexes

---

## Project Structure

```text
DBMS project/
├── database/
│   ├── schema.sql          # DDL: 11 normalized 3NF tables, constraints & indexes
│   ├── functions.sql       # SQL functions: fn_determine_zone, fn_calculate_shipping_charge
│   ├── triggers.sql        # Triggers for lifecycle validation & auto tracking_history
│   ├── procedures.sql      # Stored procedures with ACID transactions
│   ├── views.sql           # Reporting & joined views
│   ├── seed.sql            # 5 branches, 10 customers, 5 agents, 32 shipments & payments
│   └── dbms_queries.sql    # 25 meaningful DBMS demonstration queries
├── backend/
│   ├── config/db.js        # MySQL2 connection pool
│   ├── controllers/        # Auth, Public, Shipment, Admin, Agent controllers
│   ├── middleware/         # JWT authentication & role authorization
│   ├── routes/             # Express API routes
│   ├── scripts/            # initDb.js & verifyDb.js helper scripts
│   ├── utils/              # Lifecycle transitions & tracking number generator
│   └── server.js           # Express server entry point
├── frontend/
│   ├── src/
│   │   ├── api/            # Axios client with JWT interceptor
│   │   ├── components/     # Navbar, Sidebar Layout, Timeline, Dialogs, Badges
│   │   ├── context/        # AuthContext & ToastContext
│   │   ├── pages/          # Public, Admin, Customer & Delivery Agent pages
│   │   └── utils/          # INR formatters, receipt generator, transition rules
│   └── package.json
├── docs/
│   └── DBMS_Project_Documentation.md  # ER, DFD, 3NF, Data Dictionary & 20 Viva Q&As
├── .env.example
└── README.md
```

---

## Demo Login Credentials

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@courierflow.in` | `Admin@123` |
| **Customer** | `aarav.sharma@gmail.com` | `Customer@123` |
| **Delivery Agent** | `agent.indore@courierflow.in` | `Agent@123` |

*(Additional demo customers: `priya.verma@gmail.com`, `rohan.patel@gmail.com`, etc. with password `Customer@123`; additional agents: `agent.ujjain@courierflow.in`, `agent.bhopal@courierflow.in`, `agent.mumbai@courierflow.in`, `agent.delhi@courierflow.in` with password `Agent@123`.)*

---

## Setup Instructions (Windows, Node.js & MySQL Workbench)

### 1. Prerequisites
- **Node.js** (v18+ or v20+)
- **MySQL Server 8.0+** and **MySQL Workbench**

### 2. Initialize the MySQL Database

**Option A — Using MySQL Workbench (Recommended for DBMS Demo):**
1. Open **MySQL Workbench** and connect to your local MySQL Server (`localhost:3306`).
2. Open and execute the SQL files from `database/` **in this exact order**:
   1. `database/schema.sql`
   2. `database/functions.sql`
   3. `database/triggers.sql`
   4. `database/procedures.sql`
   5. `database/views.sql`
   6. `database/seed.sql`
3. *(Optional)* Open `database/dbms_queries.sql` to execute and demonstrate the 25 DBMS queries.

**Option B — Using Node.js Initialization Script:**
1. Copy `backend/.env.example` to `backend/.env` and set your MySQL password (`DB_PASSWORD`).
2. Run:
   ```powershell
   cd backend
   npm install
   npm run init-db
   npm run verify-db
   ```

### 3. Configure & Start the Backend
```powershell
cd backend
copy .env.example .env
# Edit backend\.env with your DB_USER and DB_PASSWORD
npm install
npm start
```
The Express API runs on `http://localhost:5000`. Verify health at `http://localhost:5000/api/health`.

### 4. Start the Frontend
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.
