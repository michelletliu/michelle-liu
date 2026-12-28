const assert = require('node:assert/strict');
const test = require('node:test');

const {
  findExistingMatch,
  goodreadsEdits,
  goodreadsSnapshot,
  authorsMatch,
  matchKey,
  collapseMatches,
  publishedId,
  cleanReview,
  parseCsvExport,
  parseCsvRows,
  parseCsvDate,
  cleanIsbn,
  parseOgImage,
  parseCsrfToken,
} = require('./sync-goodreads-rss.js');

const bookA = { _id: 'a', title: '1984', author: 'George Orwell' };
const bookB = { _id: 'b', title: '1984', author: 'Haruki Murakami' };

test('single title match returns that shelfItem', () => {
  const match = findExistingMatch([bookA], { author: 'George Orwell' });
  assert.equal(match, bookA);
});

test('disambiguates duplicate titles by author', () => {
  const match = findExistingMatch([bookA, bookB], { author: 'Haruki Murakami' });
  assert.equal(match._id, 'b');
});

test('does not fall back to first entry when feed item has no author', () => {
  const match = findExistingMatch([bookA, bookB], { author: null });
  assert.equal(match, null);
});

test('does not fall back to first entry when author matches none of the candidates', () => {
  const match = findExistingMatch([bookA, bookB], { author: 'Someone Else' });
  assert.equal(match, null);
});

test('authorsMatch equates full names and longer variants', () => {
  assert.equal(authorsMatch('Mary Shelley', 'Mary Wollstonecraft Shelley'), true);
  assert.equal(authorsMatch('George Orwell', 'Haruki Murakami'), false);
  assert.equal(matchKey('1984!'), '1984');
});

test('matchKey strips subtitles so long Goodreads titles match short library titles', () => {
  assert.equal(
    matchKey('Being Mortal: Medicine and What Matters in the End'),
    matchKey('Being Mortal')
  );
  assert.equal(
    matchKey("A Book of Five Rings: The Classic Guide to Strategy"),
    matchKey('A Book of Five Rings')
  );
  assert.equal(
    matchKey('Four Thousand Weeks: Time Management for Mortals'),
    'four thousand weeks'
  );
});

test('publishedId strips drafts and versions prefixes', () => {
  assert.equal(publishedId('abc'), 'abc');
  assert.equal(publishedId('drafts.abc'), 'abc');
  assert.equal(publishedId('versions.release1.abc'), 'abc');
});

test('collapseMatches merges draft+published into one published doc', () => {
  const published = { _id: 'abc', title: 'Being Mortal', author: 'Atul Gawande' };
  const draft = { _id: 'drafts.abc', title: 'Being Mortal', author: 'Atul Gawande' };
  const collapsed = collapseMatches([draft, published]);
  assert.equal(collapsed.length, 1);
  assert.equal(collapsed[0]._id, 'abc');
});

test('draft+published pair with same author matches instead of looking ambiguous', () => {
  const published = { _id: 'abc', title: 'Being Mortal', author: 'Atul Gawande' };
  const draft = { _id: 'drafts.abc', title: 'Being Mortal', author: 'Atul Gawande' };
  const match = findExistingMatch([draft, published], { author: 'Atul Gawande' });
  assert.equal(match._id, 'abc');
});

test('cleanReview keeps the bold and italic the library renders', () => {
  assert.equal(
    cleanReview('<b>An opening quote.</b><br /><br />Then the review.'),
    '<b>An opening quote.</b>\n\nThen the review.'
  );
  assert.equal(cleanReview('<i>Emphasis.</i>'), '<i>Emphasis.</i>');
});

test('cleanReview normalizes tag aliases and casing', () => {
  assert.equal(cleanReview('<STRONG>Loud</STRONG>'), '<b>Loud</b>');
  assert.equal(cleanReview('<em>Soft</em>'), '<i>Soft</i>');
  assert.equal(cleanReview('<B>Loud</B>'), '<b>Loud</b>');
});

test('cleanReview flattens tags the renderer does not support', () => {
  assert.equal(
    cleanReview('<blockquote>Quoted</blockquote>'),
    'Quoted'
  );
  assert.equal(cleanReview('<u>Underlined</u>'), 'Underlined');
  assert.equal(
    cleanReview('<a href="https://example.com">A link</a>'),
    'A link'
  );
});

test('cleanReview drops unmatched tags that would render as literal text', () => {
  assert.equal(cleanReview('An <i>unclosed quote.'), 'An unclosed quote.');
  assert.equal(cleanReview('A stray close.</b>'), 'A stray close.');
  assert.equal(
    cleanReview('<b>Kept</b> but <i>stray'),
    '<b>Kept</b> but stray'
  );
});

test('cleanReview pulls the padding out of Goodreads quote blocks', () => {
  assert.equal(
    cleanReview('<i><br />A quoted line.<br /></i>'),
    '<i>A quoted line.</i>'
  );
});

test('cleanReview collapses whitespace-only lines left by removed block tags', () => {
  assert.equal(
    cleanReview('One<br />  <br />  <br />Two'),
    'One\n\nTwo'
  );
});

test('cleanReview closes and reopens tags around a divider line', () => {
  assert.equal(
    cleanReview('<i>A quote.<br /><br />---<br /><br />Another quote.</i>'),
    '<i>A quote.</i>\n\n---\n\n<i>Another quote.</i>'
  );
});

test('cleanReview still decodes entities and returns null for empty reviews', () => {
  assert.equal(cleanReview('Tom &amp; Jerry&apos;s'), "Tom & Jerry's");
  assert.equal(cleanReview(''), null);
  assert.equal(cleanReview('<br /><br />'), null);
});

// CSV parsing

test('parseCsvDate handles YYYY/MM/DD', () => {
  assert.deepEqual(parseCsvDate('2026/01/05'), { iso: '2026-01-05', year: '2026' });
  assert.equal(parseCsvDate(''), null);
  assert.equal(parseCsvDate(null), null);
});

test('parseCsvRows handles quoted fields with commas and escaped quotes', () => {
  const csv = 'a,b,c\n"one, two","she ""said""",plain';
  const rows = parseCsvRows(csv);
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[1], ['one, two', 'she "said"', 'plain']);
});

test('parseCsvExport skips non-read shelf items and items without a date', () => {
  const csv = [
    'Book Id,Title,Author,My Rating,Date Read,Bookshelves,Exclusive Shelf,My Review',
    '1,Read Book,Author A,4,2026/01/05,,read,',
    '2,Unread Book,Author B,0,,,to-read,',
    '3,Undated Read,Author C,3,,,read,',
  ].join('\n');
  const items = parseCsvExport(csv);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Read Book');
  assert.equal(items[0].dateRead, '2026-01-05');
  assert.equal(items[0].year, '2026');
  assert.equal(items[0].cover, null);
});

test('parseCsvExport sets isFavorite from Bookshelves column', () => {
  const csv = [
    'Book Id,Title,Author,My Rating,Date Read,Bookshelves,Exclusive Shelf,My Review',
    '10,Fav Book,Author X,5,2025/06/01,favorites,read,',
    '11,Normal Book,Author Y,4,2025/07/01,,read,',
  ].join('\n');
  const items = parseCsvExport(csv);
  assert.equal(items[0].isFavorite, true);
  assert.equal(items[1].isFavorite, false);
});

test('parseCsvExport strips Goodreads series suffixes from titles', () => {
  const csv = [
    'Book Id,Title,Author,My Rating,Date Read,Bookshelves,Exclusive Shelf,My Review',
    '5,"The Handmaid\'s Tale (The Handmaid\'s Tale, #1)",Margaret Atwood,5,2024/03/01,,read,',
  ].join('\n');
  const items = parseCsvExport(csv);
  assert.equal(items[0].title, "The Handmaid's Tale");
});

test('cleanIsbn unwraps Goodreads ="…" ISBNs and drops blanks', () => {
  assert.equal(cleanIsbn('="9780060929879"'), '9780060929879');
  assert.equal(cleanIsbn('="006092987X"'), '006092987X');
  assert.equal(cleanIsbn('=""'), null);
  assert.equal(cleanIsbn(''), null);
});

test('parseCsvExport carries ISBN13, falling back to ISBN', () => {
  const csv = [
    'Book Id,Title,Author,ISBN,ISBN13,My Rating,Date Read,Bookshelves,Exclusive Shelf,My Review',
    '5129,Brave New World,Aldous Huxley,"=""0060929871""","=""9780060929879""",4,2026/12/12,,read,',
    '1,No Thirteen,Someone,"=""0060929871""","=""""",0,2026/12/01,,read,',
  ].join('\n');
  const [withIsbn13, withIsbn10] = parseCsvExport(csv);
  assert.equal(withIsbn13.isbn, '9780060929879');
  assert.equal(withIsbn10.isbn, '0060929871');
});

test('parseOgImage reads the cover and ignores the nophoto placeholder', () => {
  const cover = 'https://m.media-amazon.com/images/S/compressed.photo.goodreads.com/books/1575509280i/5129.jpg';
  assert.equal(parseOgImage(`<meta property="og:image" content="${cover}">`), cover);
  assert.equal(
    parseOgImage('<meta property="og:image" content="https://s.gr-assets.com/assets/nophoto/book/111x148.png">'),
    null
  );
  assert.equal(parseOgImage('<html></html>'), null);
});

test('parseCsrfToken reads the Rails csrf-token meta tag', () => {
  assert.equal(parseCsrfToken('<meta name="csrf-token" content="abc123" />'), 'abc123');
  assert.equal(parseCsrfToken('<html></html>'), null);
});

const syncedBook = { bookId: '1', review: 'It explores blue.', isFavorite: false };

test('copies over a review reworded on Goodreads since the last sync', () => {
  const edits = goodreadsEdits(goodreadsSnapshot(syncedBook), {
    ...syncedBook,
    review: 'It investigates blue.',
  });
  assert.deepEqual(edits, { review: 'It investigates blue.' });
});

test('copies over a favorite added on Goodreads since the last sync', () => {
  const edits = goodreadsEdits(goodreadsSnapshot(syncedBook), { ...syncedBook, isFavorite: true });
  assert.deepEqual(edits, { isLibraryFavorite: true });
});

test('copies nothing the first time a book is seen', () => {
  assert.deepEqual(goodreadsEdits(undefined, { ...syncedBook, isFavorite: true }), {});
});

test('ignores unchanged books, spacing, cleared reviews, and removed favorites', () => {
  const previous = goodreadsSnapshot({ ...syncedBook, isFavorite: true });
  assert.deepEqual(goodreadsEdits(previous, { ...syncedBook, isFavorite: true }), {});
  assert.deepEqual(goodreadsEdits(previous, { ...syncedBook, review: 'It  explores\nblue.' }), {});
  assert.deepEqual(goodreadsEdits(previous, { ...syncedBook, review: null }), {});
});
