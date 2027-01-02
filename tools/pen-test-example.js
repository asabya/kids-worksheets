/*
 * An example test for tools/pen-test.html. Serve the repository root, then open
 *   http://localhost:8000/tools/pen-test.html?script=pen-test-example.js
 * It draws a line on the capital A page and takes it back. Copy this file to
 * start a test of your own. Use a browser window without saved writing: the
 * test clears the capital A page first.
 */
penTest(async (t) => {
  const KEY = 'kw1:ink:upper:0'; // saved writing: kw1:ink:<set>:<page>
  const saved = () => JSON.parse(localStorage.getItem(KEY) || '[]');

  localStorage.removeItem(KEY);
  await t.open('upper/0');
  t.check('the page starts empty', saved().length === 0);

  await t.stroke([[200, 700], [300, 720], [400, 700]]);
  t.check('the stroke is saved', saved().length === 1);

  await t.click('#btn-undo');
  t.check('undo takes it away', saved().length === 0);
});
