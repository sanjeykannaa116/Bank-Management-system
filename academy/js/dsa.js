// Session 11: DSA Practice. Banking-flavoured array/string/hash-map problems. Each runs in the Web Worker
// runner (runJS) with a test expression; solved state is saved as "dsa:<id>". Hints explain the pattern.
const DSA = [
  { id: "maxbal", topic: "Arrays", level: "Easy", title: "Highest balance",
    task: "Write maxBalance(balances) returning the largest number in the array without Math.max(...arr). Return null for an empty array.",
    hint: "One pass: keep the best value seen so far. O(n) time, O(1) space.",
    starter: "function maxBalance(balances) {\n  \n}\nconsole.log(maxBalance([5200, 830, 12750])); // 12750",
    test: "maxBalance([5200,830,12750])===12750&&maxBalance([-5,-2])===-2&&maxBalance([])===null&&!/Math\\.max/.test(maxBalance.toString())" },
  { id: "palin", topic: "Strings", level: "Easy", title: "Palindrome reference code",
    task: "Write isPalindrome(code) that ignores case and non-letters/digits. isPalindrome(\"A1-b-B1a\") → true, isPalindrome(\"TXN12\") → false.",
    hint: "Clean with replace(/[^a-z0-9]/gi, \"\").toLowerCase(), then compare with two pointers from both ends.",
    starter: "function isPalindrome(code) {\n  \n}\nconsole.log(isPalindrome(\"A1-b-B1a\"));",
    test: "isPalindrome('A1-b-B1a')===true&&isPalindrome('TXN12')===false&&isPalindrome('')===true&&isPalindrome('Ab, ba!')===true" },
  { id: "dupe", topic: "Hash map", level: "Easy", title: "First duplicate transaction",
    task: "Write firstDuplicate(ids) returning the first transaction id that appears a second time (in reading order), or null.",
    hint: "Use a Set of ids seen so far; the first id already in the Set is the answer. O(n) instead of O(n²) nested loops.",
    starter: "function firstDuplicate(ids) {\n  \n}\nconsole.log(firstDuplicate([\"t1\", \"t2\", \"t3\", \"t2\", \"t1\"])); // t2",
    test: "firstDuplicate(['t1','t2','t3','t2','t1'])==='t2'&&firstDuplicate(['a','b'])===null&&firstDuplicate(['x','y','y','x'])==='y'" },
  { id: "twosum", topic: "Hash map", level: "Medium", title: "Two payments that match a bill",
    task: "Write pairForBill(payments, bill) returning the indexes [i, j] (i < j) of two payments that add up to bill, or null.",
    hint: "Store each value's index in a Map; for each x, check if bill - x is already in the Map. One pass, O(n).",
    starter: "function pairForBill(payments, bill) {\n  \n}\nconsole.log(pairForBill([300, 450, 1200, 750], 1200)); // [1, 3]",
    test: "JSON.stringify(pairForBill([300,450,1200,750],1200))==='[1,3]'&&pairForBill([1,2],10)===null&&JSON.stringify(pairForBill([5,5],10))==='[0,1]'" },
  { id: "window", topic: "Arrays", level: "Medium", title: "Best 3-day spending window",
    task: "Write maxWindow(spend, k) returning the largest sum of any k consecutive days. maxWindow([100, 400, 50, 300, 600], 3) → 950.",
    hint: "Sliding window: sum the first k, then for each next day add the new value and subtract the one leaving. O(n).",
    starter: "function maxWindow(spend, k) {\n  \n}\nconsole.log(maxWindow([100, 400, 50, 300, 600], 3)); // 950",
    test: "maxWindow([100,400,50,300,600],3)===950&&maxWindow([5,1,9],1)===9&&maxWindow([2,3],2)===5" },
  { id: "freq", topic: "Hash map", level: "Medium", title: "Top merchant",
    task: "Write topMerchant(txns) where txns is an array of merchant names, returning the most frequent one (on a tie, the one that reached the top count first).",
    hint: "Count with an object or Map in one pass, tracking the best so far as you go.",
    starter: "function topMerchant(txns) {\n  \n}\nconsole.log(topMerchant([\"Cafe\", \"Grocer\", \"Cafe\", \"Fuel\"])); // Cafe",
    test: "topMerchant(['Cafe','Grocer','Cafe','Fuel'])==='Cafe'&&topMerchant(['A','B','B','A'])==='B'&&topMerchant(['Z'])==='Z'" },
  { id: "brackets", topic: "Stack", level: "Medium", title: "Balanced formula brackets",
    task: "Write isBalanced(expr) that returns true when every (, [ and { in a fee formula is closed in the right order. isBalanced(\"(fee*[rate+1])\") → true, isBalanced(\"(]\") → false.",
    hint: "Push opening brackets on a stack; on a closing one, pop and check it matches. The stack must be empty at the end. O(n).",
    starter: "function isBalanced(expr) {\n  \n}\nconsole.log(isBalanced(\"(fee*[rate+1])\")); // true",
    test: "isBalanced('(fee*[rate+1])')===true&&isBalanced('(]')===false&&isBalanced('((')===false&&isBalanced('')===true&&isBalanced('{a}[b](c)')===true&&isBalanced(')(')===false" },
  { id: "sortdate", topic: "Sorting", level: "Easy", title: "Sort transactions by date",
    task: "Write sortByDate(txns) returning a NEW array of {id, date} (date as \"YYYY-MM-DD\") sorted newest first; on the same date keep the original order. Do not change the input array.",
    hint: "Copy with [...txns], then .sort((a, b) => b.date.localeCompare(a.date)). ISO dates sort correctly as strings, and Array.prototype.sort is stable.",
    starter: "function sortByDate(txns) {\n  \n}\nconsole.log(sortByDate([{ id: 1, date: \"2026-01-05\" }, { id: 2, date: \"2026-03-01\" }]));",
    test: "(()=>{const a=[{id:1,date:'2026-01-05'},{id:2,date:'2026-03-01'},{id:3,date:'2026-01-05'},{id:4,date:'2025-12-31'}];const r=sortByDate(a);return Array.isArray(r)&&r!==a&&r.map(t=>t.id).join()==='2,1,3,4'&&a[0].id===1;})()" }
];
function dsaPage() {
  const solved = DSA.filter(p => Progress.isDone("dsa:" + p.id)).length;
  return `<h2>DSA Practice</h2><p class="muted">Arrays, strings and hash maps with banking data. Solve with an efficient approach; open the hint if you get stuck.</p>
    <div class="card" style="margin-bottom:16px">Solved: ${solved}/${DSA.length} ${bar(Math.round(solved / DSA.length * 100))}</div>
    ${DSA.map(p => `<section class="card chapter" id="dsa-${p.id}">
      <h3>${esc(p.title)} <span class="muted">· ${p.topic} · ${p.level}</span> ${Progress.isDone("dsa:" + p.id) ? '<span class="pass">✔ solved</span>' : ""}</h3>
      <p>${esc(p.task)}</p><details><summary>Hint</summary><p>${esc(p.hint)}</p></details>
      ${jsRunner("d-" + p.id, p.starter)}
      <p><button class="btn" data-dsa="${p.id}">Submit</button> <span class="result" id="res-d-${p.id}"></span></p></section>`).join("")}`;
}
document.getElementById("content").addEventListener("click", async e => {
  const id = e.target.dataset.dsa;
  if (!id) return;
  const p = DSA.find(x => x.id === id), r = await runJS(content.querySelector(`[data-js="d-${id}"]`).value, p.test);
  showConsole("d-" + id, r);
  if (r.ok) Progress.toggle("dsa:" + id, true);
  const res = $("#res-d-" + id);
  res.textContent = r.ok ? "✔ Solved — all test cases pass." : "✘ Some test cases fail — check edge cases (empty input, ties).";
  res.className = "result " + (r.ok ? "ok" : "bad");
});
if (location.hash === "#dsa") render(); // app.js renders before this file loads
