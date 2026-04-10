import type { LabScenario, ScenarioId } from "@/lib/sql-lab/types";

export const SCENARIOS: LabScenario[] = [
  {
    id: "store",
    title: "Corner Store",
    subtitle: "Retail joins, totals, and HAVING practice",
    description:
      "A compact order system with customers, products, and line items for practicing joins and aggregates.",
    focus: ["JOIN", "GROUP BY", "SUM", "HAVING"],
    starterQuery: `-- Explore the product catalog first.
SELECT name, category, price
FROM products
ORDER BY price DESC;`,
    seedSql: `
      CREATE TABLE customers (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        city TEXT NOT NULL,
        tier TEXT NOT NULL
      );

      CREATE TABLE products (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        price REAL NOT NULL
      );

      CREATE TABLE orders (
        id INTEGER PRIMARY KEY,
        customer_id INTEGER NOT NULL,
        order_date TEXT NOT NULL,
        status TEXT NOT NULL,
        FOREIGN KEY (customer_id) REFERENCES customers (id)
      );

      CREATE TABLE order_items (
        id INTEGER PRIMARY KEY,
        order_id INTEGER NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders (id),
        FOREIGN KEY (product_id) REFERENCES products (id)
      );

      INSERT INTO customers (id, name, city, tier) VALUES
        (1, 'Asha Patel', 'Ahmedabad', 'gold'),
        (2, 'Marco Reed', 'Denver', 'silver'),
        (3, 'Nina Flores', 'Austin', 'gold'),
        (4, 'Omar Hassan', 'Seattle', 'bronze');

      INSERT INTO products (id, name, category, price) VALUES
        (1, 'Desk Lamp', 'home', 42.50),
        (2, 'Noise-Canceling Headphones', 'audio', 189.00),
        (3, 'Espresso Beans', 'grocery', 18.75),
        (4, 'Standing Desk', 'office', 420.00),
        (5, 'USB-C Dock', 'office', 129.99);

      INSERT INTO orders (id, customer_id, order_date, status) VALUES
        (1, 1, '2026-01-12', 'completed'),
        (2, 2, '2026-01-16', 'processing'),
        (3, 1, '2026-02-03', 'completed'),
        (4, 3, '2026-02-08', 'completed'),
        (5, 4, '2026-02-19', 'cancelled'),
        (6, 3, '2026-03-04', 'completed');

      INSERT INTO order_items (id, order_id, product_id, quantity) VALUES
        (1, 1, 1, 2),
        (2, 1, 3, 1),
        (3, 2, 5, 1),
        (4, 3, 4, 1),
        (5, 3, 5, 1),
        (6, 4, 2, 1),
        (7, 4, 3, 3),
        (8, 5, 1, 1),
        (9, 6, 3, 2),
        (10, 6, 5, 2);
    `,
    tables: [
      {
        name: "customers",
        description: "Who is buying from the store.",
        previewSql: "SELECT * FROM customers ORDER BY id LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "name", type: "TEXT" },
          { name: "city", type: "TEXT" },
          { name: "tier", type: "TEXT" },
        ],
      },
      {
        name: "products",
        description: "The catalog of items available to buy.",
        previewSql: "SELECT * FROM products ORDER BY id LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "name", type: "TEXT" },
          { name: "category", type: "TEXT" },
          { name: "price", type: "REAL" },
        ],
      },
      {
        name: "orders",
        description: "A customer order with its date and status.",
        previewSql: "SELECT * FROM orders ORDER BY order_date LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "customer_id", type: "INTEGER" },
          { name: "order_date", type: "TEXT" },
          { name: "status", type: "TEXT" },
        ],
      },
      {
        name: "order_items",
        description: "The products and quantities inside each order.",
        previewSql: "SELECT * FROM order_items ORDER BY id LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "order_id", type: "INTEGER" },
          { name: "product_id", type: "INTEGER" },
          { name: "quantity", type: "INTEGER" },
        ],
      },
    ],
    exercises: [
      {
        id: "store-expensive-products",
        title: "High-ticket products",
        prompt:
          "Return the product name and price for every product that costs more than 100, sorted from most expensive to least expensive.",
        hint: "Use WHERE on price and ORDER BY price DESC.",
        expectedColumns: ["name", "price"],
        checkerSql: `
          SELECT name, price
          FROM products
          WHERE price > 100
          ORDER BY price DESC;
        `,
      },
      {
        id: "store-order-customer",
        title: "Orders with customer names",
        prompt:
          "Show each order id, the customer name, and the order status. Sort by order_date and then id.",
        hint: "Join orders to customers on customer_id.",
        expectedColumns: ["order_id", "customer_name", "status"],
        checkerSql: `
          SELECT
            orders.id AS order_id,
            customers.name AS customer_name,
            orders.status
          FROM orders
          JOIN customers ON customers.id = orders.customer_id
          ORDER BY orders.order_date, orders.id;
        `,
        orderSensitive: true,
      },
      {
        id: "store-quantity-by-product",
        title: "Units sold by product",
        prompt:
          "For completed orders only, return each product name and the total quantity sold, highest total first.",
        hint:
          "Join products, order_items, and orders. Filter to completed orders before grouping.",
        expectedColumns: ["product_name", "total_units"],
        checkerSql: `
          SELECT
            products.name AS product_name,
            SUM(order_items.quantity) AS total_units
          FROM order_items
          JOIN orders ON orders.id = order_items.order_id
          JOIN products ON products.id = order_items.product_id
          WHERE orders.status = 'completed'
          GROUP BY products.id, products.name
          ORDER BY total_units DESC, product_name ASC;
        `,
      },
      {
        id: "store-repeat-customers",
        title: "Repeat buyers",
        prompt:
          "Find customers who have placed at least 2 orders. Return the customer name and order_count, highest count first.",
        hint: "GROUP BY customer and filter with HAVING COUNT(*) >= 2.",
        expectedColumns: ["customer_name", "order_count"],
        checkerSql: `
          SELECT
            customers.name AS customer_name,
            COUNT(*) AS order_count
          FROM orders
          JOIN customers ON customers.id = orders.customer_id
          GROUP BY customers.id, customers.name
          HAVING COUNT(*) >= 2
          ORDER BY order_count DESC, customer_name ASC;
        `,
      },
    ],
  },
  {
    id: "company",
    title: "Studio Org Chart",
    subtitle: "Departments, managers, and project staffing",
    description:
      "A people-and-project dataset for practicing joins, subqueries, and self-joins.",
    focus: ["SELF JOIN", "AVG", "SUBQUERY", "COUNT"],
    starterQuery: `-- Get familiar with the team roster.
SELECT name, salary, hire_date
FROM employees
ORDER BY salary DESC;`,
    seedSql: `
      CREATE TABLE departments (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        city TEXT NOT NULL
      );

      CREATE TABLE employees (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        department_id INTEGER NOT NULL,
        manager_id INTEGER,
        salary INTEGER NOT NULL,
        hire_date TEXT NOT NULL,
        FOREIGN KEY (department_id) REFERENCES departments (id),
        FOREIGN KEY (manager_id) REFERENCES employees (id)
      );

      CREATE TABLE projects (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        department_id INTEGER NOT NULL,
        budget INTEGER NOT NULL,
        FOREIGN KEY (department_id) REFERENCES departments (id)
      );

      CREATE TABLE assignments (
        id INTEGER PRIMARY KEY,
        employee_id INTEGER NOT NULL,
        project_id INTEGER NOT NULL,
        hours_per_week INTEGER NOT NULL,
        FOREIGN KEY (employee_id) REFERENCES employees (id),
        FOREIGN KEY (project_id) REFERENCES projects (id)
      );

      INSERT INTO departments (id, name, city) VALUES
        (1, 'Design', 'Bengaluru'),
        (2, 'Engineering', 'Pune'),
        (3, 'Operations', 'Chicago');

      INSERT INTO employees (id, name, department_id, manager_id, salary, hire_date) VALUES
        (1, 'Leah Park', 1, NULL, 112000, '2021-03-14'),
        (2, 'Jon Mills', 2, NULL, 148000, '2020-06-01'),
        (3, 'Priya Nair', 2, 2, 118000, '2022-01-08'),
        (4, 'Evan Cole', 2, 2, 104000, '2023-04-18'),
        (5, 'Sara Kim', 1, 1, 94000, '2022-09-21'),
        (6, 'Maya Brooks', 3, NULL, 99000, '2021-11-30'),
        (7, 'Luis Ortega', 3, 6, 76000, '2024-02-12');

      INSERT INTO projects (id, name, department_id, budget) VALUES
        (1, 'Pulse Mobile', 2, 540000),
        (2, 'Atlas Redesign', 1, 180000),
        (3, 'Warehouse Refresh', 3, 260000),
        (4, 'Insights API', 2, 320000);

      INSERT INTO assignments (id, employee_id, project_id, hours_per_week) VALUES
        (1, 2, 1, 10),
        (2, 3, 1, 25),
        (3, 4, 1, 20),
        (4, 1, 2, 12),
        (5, 5, 2, 30),
        (6, 6, 3, 18),
        (7, 7, 3, 24),
        (8, 2, 4, 8),
        (9, 3, 4, 16),
        (10, 4, 4, 12);
    `,
    tables: [
      {
        name: "departments",
        description: "Business units and their home office cities.",
        previewSql: "SELECT * FROM departments ORDER BY id LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "name", type: "TEXT" },
          { name: "city", type: "TEXT" },
        ],
      },
      {
        name: "employees",
        description: "Employees, salaries, and reporting structure.",
        previewSql: "SELECT * FROM employees ORDER BY id LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "name", type: "TEXT" },
          { name: "department_id", type: "INTEGER" },
          { name: "manager_id", type: "INTEGER" },
          { name: "salary", type: "INTEGER" },
          { name: "hire_date", type: "TEXT" },
        ],
      },
      {
        name: "projects",
        description: "Major workstreams owned by departments.",
        previewSql: "SELECT * FROM projects ORDER BY id LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "name", type: "TEXT" },
          { name: "department_id", type: "INTEGER" },
          { name: "budget", type: "INTEGER" },
        ],
      },
      {
        name: "assignments",
        description: "How many hours people contribute to projects each week.",
        previewSql: "SELECT * FROM assignments ORDER BY id LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "employee_id", type: "INTEGER" },
          { name: "project_id", type: "INTEGER" },
          { name: "hours_per_week", type: "INTEGER" },
        ],
      },
    ],
    exercises: [
      {
        id: "company-employee-department",
        title: "Employee directory",
        prompt:
          "Return every employee name with the department name they belong to. Sort by employee name.",
        hint: "Join employees to departments by department_id.",
        expectedColumns: ["employee_name", "department_name"],
        checkerSql: `
          SELECT
            employees.name AS employee_name,
            departments.name AS department_name
          FROM employees
          JOIN departments ON departments.id = employees.department_id
          ORDER BY employee_name ASC;
        `,
        orderSensitive: true,
      },
      {
        id: "company-above-average",
        title: "Above department average",
        prompt:
          "Find employees whose salary is above the average salary in their own department. Return employee_name, department_name, and salary.",
        hint:
          "A correlated subquery over employees can calculate the department average for each row.",
        expectedColumns: ["employee_name", "department_name", "salary"],
        checkerSql: `
          SELECT
            employees.name AS employee_name,
            departments.name AS department_name,
            employees.salary
          FROM employees
          JOIN departments ON departments.id = employees.department_id
          WHERE employees.salary > (
            SELECT AVG(inner_employees.salary)
            FROM employees AS inner_employees
            WHERE inner_employees.department_id = employees.department_id
          )
          ORDER BY employees.salary DESC, employee_name ASC;
        `,
      },
      {
        id: "company-manager-pairs",
        title: "Managers and direct reports",
        prompt:
          "List each manager with the employee who reports directly to them. Return manager_name and report_name.",
        hint: "Self-join employees to employees using manager_id.",
        expectedColumns: ["manager_name", "report_name"],
        checkerSql: `
          SELECT
            managers.name AS manager_name,
            reports.name AS report_name
          FROM employees AS reports
          JOIN employees AS managers ON managers.id = reports.manager_id
          ORDER BY manager_name ASC, report_name ASC;
        `,
      },
      {
        id: "company-project-hours",
        title: "Busy projects",
        prompt:
          "Return each project name and total assigned hours per week for projects with at least 30 assigned hours. Sort by total hours descending.",
        hint: "Join projects to assignments, SUM the hours, and filter with HAVING.",
        expectedColumns: ["project_name", "total_hours"],
        checkerSql: `
          SELECT
            projects.name AS project_name,
            SUM(assignments.hours_per_week) AS total_hours
          FROM projects
          JOIN assignments ON assignments.project_id = projects.id
          GROUP BY projects.id, projects.name
          HAVING SUM(assignments.hours_per_week) >= 30
          ORDER BY total_hours DESC, project_name ASC;
        `,
      },
    ],
  },
  {
    id: "library",
    title: "After-Hours Library",
    subtitle: "Books, members, and loan history",
    description:
      "A small lending system built for practicing subqueries, date filtering, and multi-table joins.",
    focus: ["LEFT JOIN", "NOT EXISTS", "DATE FILTER", "COUNT"],
    starterQuery: `-- Peek at the current loan activity.
SELECT *
FROM loans
ORDER BY loan_date DESC;`,
    seedSql: `
      CREATE TABLE authors (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        country TEXT NOT NULL
      );

      CREATE TABLE books (
        id INTEGER PRIMARY KEY,
        author_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        genre TEXT NOT NULL,
        published_year INTEGER NOT NULL,
        FOREIGN KEY (author_id) REFERENCES authors (id)
      );

      CREATE TABLE members (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        joined_on TEXT NOT NULL,
        city TEXT NOT NULL
      );

      CREATE TABLE loans (
        id INTEGER PRIMARY KEY,
        book_id INTEGER NOT NULL,
        member_id INTEGER NOT NULL,
        loan_date TEXT NOT NULL,
        returned_date TEXT,
        FOREIGN KEY (book_id) REFERENCES books (id),
        FOREIGN KEY (member_id) REFERENCES members (id)
      );

      INSERT INTO authors (id, name, country) VALUES
        (1, 'Rina Das', 'India'),
        (2, 'Caleb Moore', 'United States'),
        (3, 'Elena Costa', 'Portugal'),
        (4, 'Hiro Tanaka', 'Japan');

      INSERT INTO books (id, author_id, title, genre, published_year) VALUES
        (1, 1, 'Monsoon Letters', 'Literary', 2018),
        (2, 1, 'City of Rain', 'Mystery', 2022),
        (3, 2, 'Orbit Station', 'Sci-Fi', 2020),
        (4, 2, 'Zero Latitude', 'Sci-Fi', 2024),
        (5, 3, 'Salt and Light', 'History', 2017),
        (6, 4, 'Maple Street Café', 'Romance', 2021);

      INSERT INTO members (id, name, joined_on, city) VALUES
        (1, 'Amir Shah', '2024-01-10', 'Mumbai'),
        (2, 'Bea Turner', '2024-05-18', 'Portland'),
        (3, 'Chen Li', '2025-02-04', 'Singapore'),
        (4, 'Daria Ivanova', '2025-07-12', 'Prague');

      INSERT INTO loans (id, book_id, member_id, loan_date, returned_date) VALUES
        (1, 1, 1, '2026-01-05', '2026-01-19'),
        (2, 3, 2, '2026-01-22', NULL),
        (3, 2, 3, '2026-02-02', '2026-02-10'),
        (4, 4, 1, '2026-02-15', NULL),
        (5, 5, 4, '2026-03-01', '2026-03-08'),
        (6, 3, 3, '2026-03-12', '2026-03-26'),
        (7, 6, 2, '2026-03-20', NULL);
    `,
    tables: [
      {
        name: "authors",
        description: "Writers and their home countries.",
        previewSql: "SELECT * FROM authors ORDER BY id LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "name", type: "TEXT" },
          { name: "country", type: "TEXT" },
        ],
      },
      {
        name: "books",
        description: "Book catalog linked to an author.",
        previewSql: "SELECT * FROM books ORDER BY id LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "author_id", type: "INTEGER" },
          { name: "title", type: "TEXT" },
          { name: "genre", type: "TEXT" },
          { name: "published_year", type: "INTEGER" },
        ],
      },
      {
        name: "members",
        description: "People who can borrow books.",
        previewSql: "SELECT * FROM members ORDER BY id LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "name", type: "TEXT" },
          { name: "joined_on", type: "TEXT" },
          { name: "city", type: "TEXT" },
        ],
      },
      {
        name: "loans",
        description: "Borrow and return history for each book.",
        previewSql: "SELECT * FROM loans ORDER BY loan_date DESC LIMIT 5;",
        columns: [
          { name: "id", type: "INTEGER" },
          { name: "book_id", type: "INTEGER" },
          { name: "member_id", type: "INTEGER" },
          { name: "loan_date", type: "TEXT" },
          { name: "returned_date", type: "TEXT" },
        ],
      },
    ],
    exercises: [
      {
        id: "library-open-loans",
        title: "Books still out",
        prompt:
          "Return the title of every book that is currently on loan and has not been returned yet. Sort by title.",
        hint:
          "Join books to loans and filter where returned_date IS NULL. A book can appear more than once if it has multiple open loans, so think about DISTINCT.",
        expectedColumns: ["title"],
        checkerSql: `
          SELECT DISTINCT books.title
          FROM books
          JOIN loans ON loans.book_id = books.id
          WHERE loans.returned_date IS NULL
          ORDER BY books.title ASC;
        `,
      },
      {
        id: "library-prolific-authors",
        title: "Authors with multiple books",
        prompt:
          "Find authors who have written more than one book. Return author_name and book_count.",
        hint: "Join authors to books, group by author, and use HAVING COUNT(*) > 1.",
        expectedColumns: ["author_name", "book_count"],
        checkerSql: `
          SELECT
            authors.name AS author_name,
            COUNT(*) AS book_count
          FROM authors
          JOIN books ON books.author_id = authors.id
          GROUP BY authors.id, authors.name
          HAVING COUNT(*) > 1
          ORDER BY book_count DESC, author_name ASC;
        `,
      },
      {
        id: "library-sci-fi-readers",
        title: "Sci-Fi readers",
        prompt:
          "Return the distinct member names who have borrowed a Sci-Fi book, sorted alphabetically.",
        hint: "Join members, loans, and books. Filter genre = 'Sci-Fi'.",
        expectedColumns: ["member_name"],
        checkerSql: `
          SELECT DISTINCT members.name AS member_name
          FROM members
          JOIN loans ON loans.member_id = members.id
          JOIN books ON books.id = loans.book_id
          WHERE books.genre = 'Sci-Fi'
          ORDER BY member_name ASC;
        `,
      },
      {
        id: "library-never-borrowed",
        title: "Never borrowed",
        prompt:
          "List every book title that has never been borrowed. Sort by title.",
        hint:
          "A LEFT JOIN with a NULL check works well, and so does NOT EXISTS.",
        expectedColumns: ["title"],
        checkerSql: `
          SELECT books.title
          FROM books
          WHERE NOT EXISTS (
            SELECT 1
            FROM loans
            WHERE loans.book_id = books.id
          )
          ORDER BY books.title ASC;
        `,
      },
    ],
  },
];

export const DEFAULT_SCENARIO_ID: ScenarioId = SCENARIOS[0].id;

export const SCENARIO_MAP: Record<ScenarioId, LabScenario> = SCENARIOS.reduce(
  (accumulator, scenario) => {
    accumulator[scenario.id] = scenario;
    return accumulator;
  },
  {} as Record<ScenarioId, LabScenario>
);
