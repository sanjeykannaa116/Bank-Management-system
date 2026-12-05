// Session 22: Joins and Indexes (Database Phase 1), running on the in-Worker SQL engine from lessons-sql.js
// (now with INNER/LEFT JOIN, table aliases, IN (SELECT ...), CREATE [UNIQUE] INDEX and a simplified EXPLAIN).
LESSONS["database:joins"] = {
  lang: "sql",
  intro: "Relational databases split data into tables (customers, accounts, transactions) linked by keys: accounts.customer_id points at customers.id. A JOIN puts the pieces back together in one result. Every banking screen that shows a customer's name next to an account balance is a join. Run the queries on the same seeded schema as the SQL lesson.",
  chapters: [
    {
      id: "join-inner", title: "INNER JOIN and table aliases",
      explain: "FROM a JOIN b ON condition pairs every row of a with every row of b where the condition is true; rows with no partner disappear. INNER JOIN and JOIN mean the same thing. Give tables short aliases (customers c, accounts AS a) and qualify columns as c.name or a.id, which is required when both tables have a column with the same name (id, type). The ON condition is usually foreign key = primary key: a.customer_id = c.id. You can chain joins: customers → accounts → transactions.",
      syntax: `SELECT c.name, a.id AS account_id, a.balance
FROM customers c
JOIN accounts a ON a.customer_id = c.id
ORDER BY a.balance DESC;

SELECT c.name, t.amount
FROM transactions t
JOIN accounts a  ON a.id = t.account_id
JOIN customers c ON c.id = a.customer_id
WHERE t.type = 'debit';`,
      realWorld: "An account statement header (\"Asha · Savings 101 · ₹5,200\") comes from customers JOIN accounts, and the line items from accounts JOIN transactions.",
      exercise: {
        task: "List each savings account's customer name (as name), account id (as account_id) and balance, highest balance first.",
        js: SQL_SCHEMA + "SELECT * FROM accounts;\n",
        test: "same(rows,[{name:'Meena',account_id:104,balance:12750},{name:'Asha',account_id:101,balance:5200},{name:'Ravi',account_id:103,balance:830}])"
      }
    },
    {
      id: "join-left", title: "LEFT JOIN and finding missing rows",
      explain: "LEFT JOIN keeps every row of the left table even when nothing on the right matches; the right table's columns are then NULL. That makes it the tool for \"customers with no loan\" or \"accounts with no transactions\": LEFT JOIN, then WHERE right.id IS NULL (an anti-join). Put conditions about the right table in ON if you want to keep unmatched left rows; putting them in WHERE turns the LEFT JOIN back into an inner one. RIGHT JOIN is the mirror image and is rarely needed: swap the table order instead.",
      syntax: `-- every account, with its transactions if any
SELECT a.id, t.id AS txn_id, t.amount
FROM accounts a LEFT JOIN transactions t ON t.account_id = a.id;

-- accounts with no transactions at all
SELECT a.id FROM accounts a
LEFT JOIN transactions t ON t.account_id = a.id
WHERE t.id IS NULL;`,
      realWorld: "Dormant-account reports (accounts with no transactions in 12 months) and KYC follow-ups (customers with no verified document) are LEFT JOIN ... IS NULL queries.",
      exercise: {
        task: "Find the customers who have no transactions on any of their accounts: show name only. (Hint: customers JOIN accounts, LEFT JOIN transactions, keep rows where the transaction id IS NULL.)",
        js: SQL_SCHEMA + "SELECT c.name, a.id FROM customers c JOIN accounts a ON a.customer_id = c.id;\n",
        test: "same(rows,[{name:'Kiran'}])"
      }
    },
    {
      id: "join-group", title: "Joins with GROUP BY",
      explain: "Join first, then aggregate: FROM customers c JOIN accounts a ... GROUP BY c.id, c.name gives one row per customer with SUM(a.balance). Group by the key (c.id) as well as the name, because two customers can share a name. COUNT(t.id) after a LEFT JOIN counts only matched rows, so customers without transactions get 0, while COUNT(*) would count the NULL row as 1.",
      syntax: `SELECT c.name, COUNT(a.id) AS accounts, SUM(a.balance) AS total
FROM customers c JOIN accounts a ON a.customer_id = c.id
GROUP BY c.id, c.name
ORDER BY total DESC;

SELECT a.id, COUNT(t.id) AS txns
FROM accounts a LEFT JOIN transactions t ON t.account_id = a.id
GROUP BY a.id;`,
      realWorld: "A relationship manager's \"total relationship value\" per customer is SUM(balance) over a customers–accounts join.",
      exercise: {
        task: "Total balance per city: show city and total (sum of account balances of customers in that city), highest total first.",
        js: SQL_SCHEMA + "SELECT c.city, a.balance FROM customers c JOIN accounts a ON a.customer_id = c.id;\n",
        test: "same(rows,[{city:'Chennai',total:32950},{city:'Mumbai',total:830},{city:'Delhi',total:0}])"
      }
    },
    {
      id: "join-sub", title: "Subqueries with IN (SELECT ...)",
      explain: "A subquery is a SELECT inside another query. WHERE id IN (SELECT customer_id FROM accounts WHERE balance > 10000) first runs the inner query to get a list of ids, then keeps outer rows whose id is in that list. NOT IN finds rows not in the list (beware: if the subquery returns a NULL, NOT IN returns nothing, so a LEFT JOIN ... IS NULL is safer). Many subqueries can be rewritten as joins; use whichever reads more clearly, and check the plan with EXPLAIN when it matters.",
      syntax: `SELECT name FROM customers
WHERE id IN (SELECT customer_id FROM accounts WHERE balance > 10000);

SELECT id, balance FROM accounts
WHERE id NOT IN (SELECT account_id FROM transactions WHERE type = 'debit');`,
      realWorld: "Marketing lists such as \"customers who hold a current account\" are often written as IN (SELECT customer_id FROM accounts WHERE type = 'current').",
      exercise: {
        task: "Using a subquery, list the names of customers who own at least one account that has a debit transaction. Order by name.",
        js: SQL_SCHEMA + "SELECT name FROM customers;\n",
        test: "/IN\\s*\\(\\s*SELECT/i.test(src)&&same(rows,[{name:'Asha'},{name:'Meena'},{name:'Ravi'}])"
      }
    }
  ],
  mcqs: [
    { q: "Which join keeps customers who have no accounts?", options: ["INNER JOIN", "customers LEFT JOIN accounts", "accounts LEFT JOIN customers", "CROSS JOIN"], answer: 1 },
    { q: "After a LEFT JOIN, unmatched right-side columns are…", options: ["0", "NULL", "Empty strings", "Removed"], answer: 1 },
    { q: "Why write a.id instead of id in a join?", options: ["It is faster", "id exists in both tables, so it is ambiguous", "MySQL requires it always", "To rename the column"], answer: 1 },
    { q: "LEFT JOIN t ... WHERE t.id IS NULL finds…", options: ["All rows", "Left rows with no match in t", "Rows where t.id is 0", "Duplicate rows"], answer: 1 },
    { q: "COUNT(t.id) after a LEFT JOIN for a customer with no transactions gives…", options: ["1", "0", "NULL", "An error"], answer: 1 },
    { q: "NOT IN (subquery) returns no rows when the subquery…", options: ["Is empty", "Contains a NULL", "Has duplicates", "Uses ORDER BY"], answer: 1 }
  ],
  assignment: {
    title: "Assignment: customer statement queries",
    brief: "Write the joins behind a customer statement page.",
    requirements: [
      "Customer name, account id, type and balance for one customer (JOIN)",
      "All transactions for that customer with the account type next to each (two joins)",
      "Accounts with no transactions (LEFT JOIN ... IS NULL)",
      "Number of transactions and total debited per customer, including customers with 0 (LEFT JOIN + COUNT(t.id))"
    ],
    js: SQL_SCHEMA + "SELECT c.name, a.id, a.type, a.balance FROM customers c JOIN accounts a ON a.customer_id = c.id WHERE c.id = 1;\n"
  }
};
LESSONS["database:indexes"] = {
  lang: "sql",
  intro: "An index is a sorted lookup structure (a B-tree in MySQL InnoDB) that lets the database jump to matching rows instead of reading the whole table. Indexes make reads fast and writes slightly slower, so you add them for the queries you actually run. This engine records indexes and has a simplified EXPLAIN: type \"ref\" with a key means an index is used, \"ALL\" means a full table scan.",
  chapters: [
    {
      id: "idx-create", title: "CREATE INDEX and EXPLAIN",
      explain: "Without an index, WHERE account_id = 104 reads every row (a full scan, type ALL). CREATE INDEX idx_name ON table (column) builds an index; the primary key is indexed automatically. Index the columns you filter on (WHERE), join on (foreign keys like transactions.account_id) and sort by. Put EXPLAIN before a SELECT to see the plan: which index (key) is used and roughly how many rows are examined. Wrapping the column in a function (WHERE UPPER(name) = 'ASHA') or a leading wildcard (LIKE '%sha') stops the index being used.",
      syntax: `EXPLAIN SELECT * FROM transactions WHERE account_id = 104;   -- type ALL, rows 6
CREATE INDEX idx_tx_account ON transactions (account_id);
EXPLAIN SELECT * FROM transactions WHERE account_id = 104;   -- type ref, key idx_tx_account, rows 2
DROP INDEX idx_tx_account ON transactions;                   -- MySQL syntax (not in this engine)`,
      realWorld: "Opening a statement for one account among 500 million transactions takes milliseconds only because transactions.account_id is indexed.",
      exercise: {
        task: "Create an index named idx_tx_account on transactions(account_id), then EXPLAIN SELECT * FROM transactions WHERE account_id = 104 so the plan shows the index being used.",
        js: "EXPLAIN SELECT * FROM transactions WHERE account_id = 104;\n",
        test: "(db.transactions.idx||[]).some(x=>x.name==='idx_tx_account'&&x.cols[0]==='account_id')&&rows[0].type==='ref'&&rows[0].key==='idx_tx_account'&&rows[0].rows===2"
      }
    },
    {
      id: "idx-composite", title: "Composite and UNIQUE indexes",
      explain: "A composite index covers several columns in order: INDEX (customer_id, type) helps WHERE customer_id = 1 and WHERE customer_id = 1 AND type = 'savings', but not WHERE type = 'savings' alone. This is the leftmost-prefix rule, so put the column you always filter on first. A UNIQUE index also enforces that no two rows share the value(s): creating it fails if duplicates exist, and later INSERTs of a duplicate fail with \"Duplicate entry\". Use it for emails, card numbers and account numbers. Don't index everything: each index uses disk and slows every INSERT/UPDATE.",
      syntax: `CREATE INDEX idx_acc_cust_type ON accounts (customer_id, type);
EXPLAIN SELECT * FROM accounts WHERE customer_id = 1 AND type = 'savings';  -- uses the index
EXPLAIN SELECT * FROM accounts WHERE type = 'savings';                       -- ALL: not leftmost
CREATE UNIQUE INDEX idx_customer_name ON customers (name);
INSERT INTO customers (name, city) VALUES ('Asha', 'Pune');  -- Duplicate entry`,
      realWorld: "Login lookups use a UNIQUE index on users.email: it makes the lookup instant and guarantees two people can't register the same email.",
      exercise: {
        task: "Create a composite index idx_acc_cust_type on accounts(customer_id, type) and a UNIQUE index idx_customer_name on customers(name). Finish with an EXPLAIN of a query for customer 1's savings accounts that uses the composite index.",
        js: "-- your CREATE INDEX statements, then EXPLAIN SELECT ...\n",
        test: "(()=>{const a=(db.accounts.idx||[]).find(x=>x.name==='idx_acc_cust_type'),u=(db.customers.idx||[]).find(x=>x.name==='idx_customer_name');return !!a&&same(a.cols,['customer_id','type'])&&!!u&&u.unique&&rows[0].key==='idx_acc_cust_type'&&rows[0].rows===1})()"
      }
    }
  ],
  mcqs: [
    { q: "What does EXPLAIN type ALL mean?", options: ["All indexes used", "Full table scan", "All rows returned", "Query cached"], answer: 1 },
    { q: "INDEX (customer_id, type) helps which WHERE?", options: ["type = 'savings' only", "customer_id = 1", "balance > 100", "None"], answer: 1 },
    { q: "Cost of adding many indexes?", options: ["None", "Slower writes and more disk", "Slower reads", "Data loss"], answer: 1 },
    { q: "Which WHERE can use an index on name?", options: ["UPPER(name) = 'ASHA'", "name LIKE '%sha'", "name = 'Asha'", "LENGTH(name) = 4"], answer: 2 },
    { q: "A UNIQUE index on email…", options: ["Only speeds up reads", "Also rejects duplicate emails", "Encrypts emails", "Sorts the table"], answer: 1 }
  ],
  assignment: {
    title: "Assignment: index plan for the banking app",
    brief: "Choose and justify indexes for the app's real queries.",
    requirements: [
      "List the 4 most frequent queries (statement, login, low-balance alert, customer search)",
      "Create the indexes they need (foreign keys, composite where useful, UNIQUE where values must be unique)",
      "Show EXPLAIN before and after for each query",
      "Name one query an index cannot help and explain why"
    ],
    js: "EXPLAIN SELECT * FROM transactions WHERE account_id = 101;\nCREATE INDEX idx_tx_account ON transactions (account_id);\nEXPLAIN SELECT * FROM transactions WHERE account_id = 101;\n"
  }
};
// SQL Daily Challenge (lang "sql": Run and Submit go through sqlProgram).
if (typeof CHALLENGES !== "undefined") CHALLENGES.push({ id: "sql-top", title: "Richest customer per city (SQL)", level: "Medium", minutes: 10, lang: "sql",
  task: "Write one query returning city and richest (the highest single account balance among customers in that city), ordered by city A–Z.",
  starter: SQL_SCHEMA + "SELECT * FROM customers;\n",
  test: "same(rows,[{city:'Chennai',richest:15000},{city:'Delhi',richest:0},{city:'Mumbai',richest:830}])" });
