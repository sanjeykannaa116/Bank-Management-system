// Session 10: jQuery (Frontend Phase 2). lib: "jquery" makes the DOM runner load js/vendor/jquery.min.js
// into the sandbox; $.ajax/$.getJSON are mocked: "/api/accounts" returns [{id, owner, balance}], others 404.
LESSONS["frontend:jquery"] = {
  lib: "jquery",
  intro: "jQuery is a small library that wraps the DOM with a short, chainable API: $(selector) finds elements, then methods like .text(), .addClass() and .on() act on all of them at once. Modern code often uses plain JS, but jQuery still powers many existing banking and admin sites, so you need to read and maintain it.",
  chapters: [
    {
      id: "jq-selectors",
      title: "Selectors and $(document).ready",
      explain: "$(\"css selector\") returns a jQuery object wrapping every match (never null, so no crashes when nothing matches). .length tells how many matched. .first(), .eq(i), .find() and .filter() narrow the set. $(fn) runs fn once the DOM is ready. Getters read the first element; setters change all of them.",
      syntax: `$(function () {
  const rows = $("#txns li");          // all list items
  console.log(rows.length);            // 3
  console.log(rows.first().text());    // first item's text
  $(".debit").css("color", "red");     // set on every match
});`,
      realWorld: "A legacy net-banking statement page highlights every overdue bill with one line: $(\".bill.overdue\").css(\"background\", \"#fee\").",
      exercise: {
        task: "Using jQuery: log the number of .acct items, then set the text of #count to \"3 accounts\" (use the length, not a hard-coded 3), and add the class \"top\" to the .acct with the highest data-balance.",
        dom: '<p id="count"></p>\n<ul>\n  <li class="acct" data-balance="5200">Asha</li>\n  <li class="acct" data-balance="12750">Meena</li>\n  <li class="acct" data-balance="830">Ravi</li>\n</ul>',
        js: "$(function () {\n  const accts = $(\".acct\");\n  // your code\n});\n",
        test: "logs.includes('3')&&$('#count').text()==='3 accounts'&&$('.top').length===1&&$('.top').text()==='Meena'"
      }
    },
    {
      id: "jq-dom",
      title: "Changing content, classes and elements",
      explain: ".text(v) and .html(v) set content, .val() reads/sets inputs, .attr(name, v) sets attributes, .addClass/.removeClass/.toggleClass manage classes, and .append()/.prepend()/.remove() add or delete elements. Most setters return the jQuery object, so you can chain: $(el).addClass(\"a\").text(\"b\").",
      syntax: `$("#status").text("Approved").addClass("ok");
$("#list").append("<li>New payee</li>");
$(".expired").remove();
$("#amount").val(500);`,
      realWorld: "After a transfer succeeds, the page appends the new transaction to the history list and toggles the balance card to a 'just updated' style.",
      exercise: {
        task: "Append an <li class=\"payee\"> for each name in the names array to #payees, remove the .placeholder item, and set #total text to \"Payees: 3\".",
        dom: '<p id="total"></p>\n<ul id="payees"><li class="placeholder">No payees yet</li></ul>',
        js: "const names = [\"Asha\", \"Ravi\", \"Meena\"];\n$(function () {\n  // your code\n});\n",
        test: "$('#payees .payee').length===3&&$('#payees .payee').eq(1).text()==='Ravi'&&!$('.placeholder').length&&$('#total').text()==='Payees: 3'"
      }
    },
    {
      id: "jq-events",
      title: "Events and delegation",
      explain: ".on(\"click\", fn) attaches a handler to every matched element; inside, $(this) is the clicked element. For elements added later use delegation: $(parent).on(\"click\", \".child\", fn). e.preventDefault() stops a form submit. .trigger(\"click\") fires an event from code (handy in tests).",
      syntax: `$("#txns").on("click", ".txn", function () {
  $(this).toggleClass("selected");
});
$("#form").on("submit", function (e) {
  e.preventDefault();
  console.log($("#amt").val());
});`,
      realWorld: "In a transaction list that grows with infinite scroll, one delegated handler on the list lets every new row open its details.",
      exercise: {
        task: "Use one delegated handler on #list so clicking any .item (including ones added later) toggles the class \"picked\" on it. Then handle the #add button: each click appends a new <li class=\"item\">New</li>.",
        dom: '<button id="add">Add</button>\n<ul id="list"><li class="item">Bill A</li></ul>',
        js: "$(function () {\n  // delegation on #list, click handler on #add\n});\n",
        test: "($('#add').trigger('click'),$('#list .item').length===2&&($('#list .item').last().trigger('click'),$('#list .item').first().trigger('click'),$('.picked').length===2)&&($('#list .item').last().trigger('click'),$('.picked').length===1))"
      }
    },
    {
      id: "jq-ajax",
      title: "AJAX with $.getJSON",
      explain: "$.getJSON(url) and $.ajax({ url }) load data without reloading the page. They return a promise-like object: .done(data => ...) on success, .fail(err => ...) on error, .always() for both — and you can await it. In this sandbox \"/api/accounts\" returns [{id, owner, balance}] and every other URL fails with status 404.",
      syntax: `$.getJSON("/api/accounts")
  .done(accounts => {
    accounts.forEach(a => $("#list").append(\`<li>\${a.owner}</li>\`));
  })
  .fail(() => $("#err").text("Could not load accounts"));`,
      realWorld: "Older bank portals refresh the mini-statement widget every minute with $.ajax without reloading the whole page.",
      exercise: {
        task: "Load \"/api/accounts\" with $.getJSON and append one <li> per account to #accts with text \"Owner: balance\" (e.g. \"Asha: 5200\"). Then request \"/api/missing\" and in .fail set #err text to \"Not found\".",
        dom: '<ul id="accts"></ul>\n<p id="err"></p>',
        js: "$(function () {\n  // $.getJSON(...).done(...)\n});\n",
        test: "$('#accts li').length===3&&$('#accts li').first().text()==='Asha: 5200'&&$('#err').text()==='Not found'"
      }
    }
  ],
  mcqs: [
    { q: "What does $(\".acct\") return when nothing matches?", options: ["null", "undefined", "An empty jQuery object (length 0)", "It throws an error"], answer: 2 },
    { q: "Which runs code once the DOM is ready?", options: ["$(fn)", "$.ready = fn", "window.jquery(fn)", "$(\"body\").load(fn)"], answer: 0 },
    { q: "Inside .on(\"click\", fn), how do you wrap the clicked element?", options: ["$(event)", "$(this)", "this.$", "$.target"], answer: 1 },
    { q: "Why use $(\"#list\").on(\"click\", \".item\", fn)?", options: ["It is faster to type", "It also handles .item elements added later", "It prevents default", "It only fires once"], answer: 1 },
    { q: "Which handles a failed $.getJSON request?", options: [".catchError()", ".fail()", ".error404()", ".reject()"], answer: 1 },
    { q: "$(\"#a\").addClass(\"x\").text(\"y\") works because…", options: ["Setters return the jQuery object (chaining)", "jQuery is async", "addClass returns a string", "It doesn't work"], answer: 0 }
  ],
  assignment: {
    title: "Assignment: jQuery payee manager",
    brief: "Build a payee manager for a banking app with jQuery only. Press Run to try it.",
    requirements: [
      "On load, fetch \"/api/accounts\" with $.getJSON and list each owner in #payees",
      "Submitting the form (preventDefault) appends the typed name; ignore empty names",
      "Clicking a payee (delegated handler) marks it .fav; show the count of favourites in #favs",
      "Show \"Could not load payees\" in #msg if the request fails"
    ],
    dom: '<form id="f"><input id="name" placeholder="Payee name"> <button>Add</button></form>\n<p id="msg"></p><p>Favourites: <span id="favs">0</span></p>\n<ul id="payees"></ul>',
    js: "$(function () {\n  // your code\n});\n",
    css: ".fav { font-weight: bold; color: teal; }"
  }
};
// Session 12: optional effects chapter (tests set $.fx.off = true so animations finish instantly).
LESSONS["frontend:jquery"].chapters.push({
  id: "jq-effects",
  title: "Effects: hide, show, fade and slide",
  explain: ".hide() / .show() / .toggle() switch display; .fadeIn() / .fadeOut() animate opacity; .slideUp() / .slideDown() / .slideToggle() animate height. Each takes an optional duration (ms or \"fast\"/\"slow\") and a callback run when the animation ends. .is(\":visible\") tells whether an element is shown. $.fx.off = true turns animations off (useful in tests and for users who prefer reduced motion).",
  syntax: `$("#details").slideToggle(200);
$("#toast").fadeIn("fast", function () {
  setTimeout(() => $(this).fadeOut(), 2000);
});
console.log($("#details").is(":visible"));`,
  realWorld: "An FAQ page on a bank site uses slideToggle to expand each answer, and a 'Transfer successful' toast fades in and out.",
  exercise: {
    task: "Hide #details on load with .hide(). Clicking #more should .slideToggle() #details and switch the button text between \"Show details\" and \"Hide details\". Clicking #save fades in #toast (it starts hidden by CSS).",
    dom: '<button id="more">Show details</button>\n<div id="details">IFSC: MYBK0001234 · Branch: Chennai</div>\n<button id="save">Save</button>\n<p id="toast" style="display:none">Saved!</p>',
    js: "$(function () {\n  // your code\n});\n",
    test: "($.fx.off=true,!$('#details').is(':visible')&&($('#more').trigger('click'),$('#details').is(':visible')&&$('#more').text()==='Hide details')&&($('#more').trigger('click'),!$('#details').is(':visible')&&$('#more').text()==='Show details')&&($('#save').trigger('click'),$('#toast').is(':visible')))"
  }
});
LESSONS["frontend:jquery"].mcqs.push({ q: "Which method animates an element's height open/closed?", options: [".fadeToggle()", ".slideToggle()", ".toggleClass()", ".animateHeight()"], answer: 1 });
