// Session 23: Stored Procedures (with transactions) and Database Design, on the in-Worker SQL engine
// (lessons-sql.js now supports CREATE PROCEDURE ... BEGIN ... END, CALL, START TRANSACTION, COMMIT, ROLLBACK).
LESSONS["database:stored-procedures"] = {
  lang: "sql",
  intro: "A stored procedure is a named block of SQL saved inside the database and run with CALL. Banks use them so every app (mobile, branch, ATM) runs the exact same, tested logic for things like transfers, and so the database can check permissions on the procedure instead of on raw tables. Transactions make a group of statements all-or-nothing. In real MySQL you wrap a procedure in DELIMITER $$ ... $$ so the client doesn't split it at the inner semicolons; this engine doesn't need that.",
  chapters: [
    {
      id: "proc-basic", title: "CREATE PROCEDURE and CALL",
      explain: "CREATE PROCEDURE name(IN param TYPE, ...) BEGIN statements; END defines the procedure; CALL name(values) runs it. IN parameters are inputs; inside the body you use them like column values. A SELECT inside the procedure returns a result set to the caller. Procedures can also UPDATE, INSERT and DELETE. Drop and recreate (DROP PROCEDURE IF EXISTS name) to change one. Real MySQL also has OUT parameters, variables (DECLARE), IF/LOOP and error handlers; the in-browser engine supports IN parameters only.",
      syntax: `CREATE PROCEDURE accounts_of(IN cust INT)
BEGIN
  SELECT id, type, balance FROM accounts WHERE customer_id = cust;
END;

CALL accounts_of(1);   -- Asha's accounts`,
      realWorld: "Core banking systems expose procedures such as sp_get_statement(account_id, from_date, to_date) so every channel builds statements the same way.",
      exercise: {
        task: "Create a procedure low_balance(IN min_bal INT) that returns id and balance of accounts whose balance is below min_bal, lowest first. Then CALL low_balance(1000).",
        js: SQL_SCHEMA + "CREATE PROCEDURE low_balance(IN min_bal INT)\nBEGIN\n  -- your SELECT here\nEND;\n\nCALL low_balance(1000);\n",
        test: "same(rows,[{id:105,balance:0},{id:103,balance:830}])&&!!(db.__procs||{}).low_balance&&same(sql('CALL low_balance(6000)').map(r=>r.id),[105,103,101])"
      }
    },
    {
      id: "proc-tx", title: "Transactions: START TRANSACTION, COMMIT, ROLLBACK",
      explain: "A transfer is two updates: debit one account, credit another. If the system crashes between them, money disappears. A transaction groups statements so they all happen (COMMIT) or none do (ROLLBACK). This is the A (atomicity) in ACID; the others are Consistency (constraints hold), Isolation (concurrent transactions don't see each other's half-done work) and Durability (committed data survives a crash). In MySQL only InnoDB tables are transactional. In a real procedure you would check the balance with IF ... THEN ROLLBACK, or use an error handler (DECLARE EXIT HANDLER FOR SQLEXCEPTION ROLLBACK).",
      syntax: `START TRANSACTION;
UPDATE accounts SET balance = balance - 500 WHERE id = 101;
UPDATE accounts SET balance = balance + 500 WHERE id = 103;
COMMIT;           -- both changes saved

START TRANSACTION;
DELETE FROM transactions;
ROLLBACK;         -- oops: undone, all 6 rows are back`,
      realWorld: "Every UPI/NEFT transfer is a database transaction: the debit, the credit and the ledger insert commit together or not at all.",
      exercise: {
        task: "Create a procedure transfer(IN src INT, IN dst INT, IN amt INT) that, inside START TRANSACTION ... COMMIT, subtracts amt from account src, adds it to account dst and inserts a debit row into transactions for src. CALL transfer(102, 105, 4000).",
        js: SQL_SCHEMA + "CREATE PROCEDURE transfer(IN src INT, IN dst INT, IN amt INT)\nBEGIN\n  START TRANSACTION;\n  -- debit, credit, log\n  COMMIT;\nEND;\n\nCALL transfer(102, 105, 4000);\n",
        test: "db.accounts.find(a=>a.id===102).balance===11000&&db.accounts.find(a=>a.id===105).balance===4000&&db.transactions.some(t=>t.account_id===102&&t.type==='debit'&&t.amount===4000)&&/START\\s+TRANSACTION/i.test(src)&&/COMMIT/i.test(src)"
      }
    },
    {
      id: "proc-rollback", title: "Undoing a bad batch with ROLLBACK",
      explain: "Run risky batch jobs (fee charges, interest postings) inside a transaction, check the result with a SELECT, then COMMIT if it's right or ROLLBACK if not. Until COMMIT, other sessions don't see your changes (with the default REPEATABLE READ isolation). Statements like CREATE TABLE cause an implicit commit in MySQL, so keep DDL out of transactions.",
      syntax: `START TRANSACTION;
UPDATE accounts SET balance = balance - 100 WHERE type = 'savings';   -- monthly fee
SELECT id, balance FROM accounts WHERE balance < 0;                    -- check
ROLLBACK;                                                              -- a balance went negative`,
      realWorld: "Ops teams run month-end fee scripts in a transaction and roll back if any account would go negative.",
      exercise: {
        task: "Start a transaction, charge a 1000 fee to every savings account, then ROLLBACK (Ravi would go negative). Finish with SELECT id, balance FROM accounts WHERE type = 'savings' to show the balances are unchanged.",
        js: SQL_SCHEMA + "START TRANSACTION;\n\n",
        test: "same(rows,[{id:101,balance:5200},{id:103,balance:830},{id:104,balance:12750}])&&/ROLLBACK/i.test(src)&&/UPDATE/i.test(src)"
      }
    }
  ],
  mcqs: [
    { q: "How do you run a stored procedure?", options: ["EXEC PROC", "CALL name(args)", "RUN name", "SELECT name()"], answer: 1 },
    { q: "ROLLBACK does what?", options: ["Saves changes", "Undoes changes since START TRANSACTION", "Drops the table", "Restarts MySQL"], answer: 1 },
    { q: "The A in ACID stands for…", options: ["Availability", "Atomicity", "Accuracy", "Authorization"], answer: 1 },
    { q: "Why DELIMITER $$ in the MySQL client?", options: ["Faster procedures", "So inner ; don't end the CREATE PROCEDURE", "To add comments", "Required by InnoDB"], answer: 1 },
    { q: "A good reason to use procedures in banking?", options: ["They avoid indexes", "Same tested logic for every channel + permission on the procedure", "They make SELECT optional", "They disable transactions"], answer: 1 }
  ],
  assignment: {
    title: "Assignment: safe transfer procedure",
    brief: "Design the transfer procedure a real bank would deploy.",
    requirements: [
      "transfer(src, dst, amt) with debit, credit and two ledger rows (debit + credit) in one transaction",
      "Describe in comments how MySQL would reject amt <= 0 or an insufficient balance (IF ... THEN SIGNAL / ROLLBACK)",
      "A statement(account) procedure returning that account's transactions",
      "Test both with CALL and show the balances before and after"
    ],
    js: SQL_SCHEMA + "CREATE PROCEDURE statement(IN acc INT)\nBEGIN\n  SELECT * FROM transactions WHERE account_id = acc;\nEND;\nCALL statement(101);\n"
  }
};
LESSONS["database:database-design"] = {
  lang: "sql",
  intro: "Database design decides which tables exist, what columns they hold and how they link. Good design avoids duplicated data, so an address changes in one place and reports can't disagree. You model entities and relationships (an ER diagram), choose keys, then normalise to third normal form.",
  chapters: [
    {
      id: "dd-er", title: "Entities, relationships and keys",
      explain: "An entity is a thing you store (Customer, Account, Transaction); each becomes a table. Every table gets a primary key: a column that uniquely identifies a row (usually an AUTO_INCREMENT id, a surrogate key, rather than a natural key like a phone number that can change). Relationships: one-to-many (a customer has many accounts) is a foreign key on the many side (accounts.customer_id). Many-to-many (customers ↔ accounts for joint accounts) needs a junction table (account_holders(customer_id, account_id)) whose primary key is the pair. One-to-one is rare: a foreign key with a UNIQUE constraint.",
      syntax: `CREATE TABLE branches (id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(80), ifsc CHAR(11) UNIQUE);
-- many-to-many: joint account holders
CREATE TABLE account_holders (
  customer_id INT NOT NULL,
  account_id  INT NOT NULL,
  role VARCHAR(20),              -- 'primary' / 'joint'
  PRIMARY KEY (customer_id, account_id),
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (account_id)  REFERENCES accounts(id)
);`,
      realWorld: "Joint accounts and nominees are the classic banking many-to-many: one account, several people; one person, several accounts.",
      exercise: {
        task: "Create a junction table account_holders with columns customer_id, account_id and role (composite primary key + two foreign keys), then insert Asha (1) as 'primary' and Ravi (2) as 'joint' on account 101.",
        js: SQL_SCHEMA + "CREATE TABLE account_holders (\n  \n);\n",
        test: "!!db.account_holders&&same(db.account_holders.cols,['customer_id','account_id','role'])&&db.account_holders.length===2&&db.account_holders.some(r=>r.customer_id===2&&r.account_id===101&&r.role==='joint')&&/FOREIGN\\s+KEY/i.test(src)"
      }
    },
    {
      id: "dd-normal", title: "Normalisation: 1NF, 2NF, 3NF",
      explain: "1NF: every column holds one value (no 'phones = 98400, 98401' lists, no phone1/phone2/phone3 columns) and rows have a key. 2NF: with a composite key, every non-key column depends on the whole key (in account_holders(customer_id, account_id, customer_name), name depends only on customer_id, so move it out). 3NF: no non-key column depends on another non-key column (in branches(id, ifsc, city, city_state), state depends on city, so cities get their own table). Rule of thumb: every fact stored once, linked by ids. Denormalise later and on purpose (reporting tables, caches) when reads need it.",
      syntax: `-- Bad (one wide table): loans(loan_id, customer_name, customer_city, branch_name, branch_ifsc, amount)
-- Good:
CREATE TABLE branches (id INT PRIMARY KEY, name VARCHAR(80), ifsc CHAR(11));
CREATE TABLE loans (id INT PRIMARY KEY, customer_id INT, branch_id INT, amount DECIMAL(12,2),
  FOREIGN KEY (customer_id) REFERENCES customers(id), FOREIGN KEY (branch_id) REFERENCES branches(id));`,
      realWorld: "If a branch's IFSC is copied onto every loan row, a branch merger means updating millions of rows and missing some; normalised, it's one UPDATE on branches.",
      exercise: {
        task: "The denormalised table loan_report(loan_id, customer_name, customer_city, branch_name, branch_ifsc, amount) duplicates data. Split it: create branches(id, name, ifsc) and loans(id, customer_id, branch_id, amount) (customers already exists), then insert branch 1 ('Anna Nagar', 'BANK0001234') and a 50000 loan for customer 3 at branch 1.",
        js: SQL_SCHEMA + "-- loan_report(loan_id, customer_name, customer_city, branch_name, branch_ifsc, amount)\n\n",
        test: "!!db.branches&&!!db.loans&&same(db.branches.cols,['id','name','ifsc'])&&same(db.loans.cols,['id','customer_id','branch_id','amount'])&&db.loans.some(l=>l.customer_id===3&&l.branch_id===1&&l.amount===50000)&&db.branches.some(b=>b.ifsc==='BANK0001234')"
      }
    }
  ],
  mcqs: [
    { q: "A customer has many accounts. Where is the foreign key?", options: ["customers.account_id", "accounts.customer_id", "A junction table", "Nowhere"], answer: 1 },
    { q: "Joint accounts (many customers ↔ many accounts) need…", options: ["A JSON column", "A junction table", "Two primary keys in accounts", "A view"], answer: 1 },
    { q: "phone1, phone2, phone3 columns break…", options: ["1NF", "2NF", "3NF", "Nothing"], answer: 0 },
    { q: "branches(id, city, state): state depends on city. Which form is broken?", options: ["1NF", "2NF", "3NF", "BCNF only"], answer: 2 },
    { q: "Why prefer a surrogate id over a phone number as PK?", options: ["Phones are longer", "Natural values can change or repeat", "Ids are encrypted", "MySQL requires it"], answer: 1 }
  ],
  assignment: {
    title: "Assignment: design the banking schema",
    brief: "Produce a normalised (3NF) schema for the Bank Management System.",
    requirements: [
      "ER diagram (text or drawing): customers, accounts, account_holders, transactions, branches, loans, employees",
      "CREATE TABLE statements with primary keys, foreign keys, NOT NULL and UNIQUE where needed",
      "Explain one place you checked 1NF, 2NF and 3NF",
      "Name one table you'd denormalise for reporting and why"
    ],
    js: "CREATE TABLE employees (id INT AUTO_INCREMENT PRIMARY KEY, branch_id INT, name VARCHAR(80), FOREIGN KEY (branch_id) REFERENCES branches(id));\n"
  }
};
