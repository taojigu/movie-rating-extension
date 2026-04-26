// popup.js
// Asks the active tab's content script for the movie list, then renders it.

const HOST_REGEX = /(^|\.)(yfsp\.tv|iyf\.tv)$/i;

const $status   = document.getElementById('status');
const $list     = document.getElementById('list');
const $toolbar  = document.getElementById('toolbar');
const $filter   = document.getElementById('filter');
const $count    = document.getElementById('count');
const $totalCnt = document.getElementById('totalCount');
const $rescan   = document.getElementById('rescan');

let allMovies = [];

function setStatus(text, isError) {
  $status.hidden = false;
  $status.textContent = text;
  $status.classList.toggle('error', !!isError);
}
function hideStatus() { $status.hidden = true; }

function buildDoubanUrl(title) {
  return 'https://search.douban.com/movie/subject_search?search_text=' +
    encodeURIComponent(title);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function render(movies) {
  $list.innerHTML = '';
  if (!movies.length) {
    const li = document.createElement('li');
    li.className = 'empty';
    li.textContent = '没有匹配的影片';
    $list.appendChild(li);
    return;
  }

  const frag = document.createDocumentFragment();
  movies.forEach(function (m) {
    const li = document.createElement('li');
    li.className = 'item';

    const subParts = [];
    if (m.tags)   subParts.push('<span class="tags">' + escapeHtml(m.tags) + '</span>');
    if (m.rating) subParts.push('<span class="rating">★ ' + escapeHtml(m.rating) + '</span>');
    if (m.status) subParts.push('<span class="status">' + escapeHtml(m.status) + '</span>');

    li.innerHTML =
      (m.image
        ? '<img class="thumb" src="' + escapeHtml(m.image) + '" alt="" referrerpolicy="no-referrer" loading="lazy">'
        : '<div class="thumb"></div>') +
      '<div class="meta">' +
        '<div class="title"><a href="' + escapeHtml(m.link) + '" target="_blank" rel="noopener noreferrer" title="' + escapeHtml(m.title) + '">' +
          escapeHtml(m.title) +
        '</a></div>' +
        (subParts.length ? '<div class="sub">' + subParts.join(' · ') + '</div>' : '') +
      '</div>' +
      '<a class="douban-btn" href="' + escapeHtml(buildDoubanUrl(m.title)) + '" target="_blank" rel="noopener noreferrer" title="在豆瓣搜索 «' + escapeHtml(m.title) + '»">豆瓣</a>';

    frag.appendChild(li);
  });
  $list.appendChild(frag);
}

function applyFilter() {
  const q = ($filter.value || '').trim().toLowerCase();
  const filtered = q
    ? allMovies.filter(function (m) { return m.title.toLowerCase().includes(q); })
    : allMovies;
  render(filtered);
  $count.textContent = q ? (filtered.length + ' / ' + allMovies.length) : '';
}

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0];
}

function isSupportedHost(url) {
  try {
    const u = new URL(url);
    return HOST_REGEX.test(u.hostname);
  } catch (e) { return false; }
}

async function ensureContentScript(tabId) {
  // If the content script is already running (because of the static manifest match),
  // sendMessage will succeed. If not (extension freshly installed and the page wasn't
  // reloaded), we inject it on demand.
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tabId },
      files: ['content.js']
    });
  } catch (e) {
    // ignore — possibly it's already there or the page is restricted
  }
}

async function scan() {
  setStatus('正在扫描…');
  $list.innerHTML = '';
  $toolbar.hidden = true;
  $totalCnt.textContent = '0';

  const tab = await getActiveTab();
  if (!tab || !tab.id) {
    setStatus('无法访问当前标签页', true);
    return;
  }
  if (!isSupportedHost(tab.url || '')) {
    setStatus('请在 yfsp.tv 或 iyf.tv 页面上使用本插件', true);
    return;
  }

  await ensureContentScript(tab.id);

  let response;
  try {
    response = await chrome.tabs.sendMessage(tab.id, { type: 'YFSP_SCAN' });
  } catch (e) {
    setStatus('扫描失败：' + (e && e.message ? e.message : '请刷新页面后重试'), true);
    return;
  }

  if (!response || !response.ok) {
    setStatus('扫描失败：' + ((response && response.error) || '未知错误'), true);
    return;
  }

  allMovies = response.movies || [];
  $totalCnt.textContent = String(allMovies.length);

  if (!allMovies.length) {
    setStatus('当前页面未找到影片。请滚动到列表所在区域后再扫描。', true);
    return;
  }

  hideStatus();
  $toolbar.hidden = false;
  applyFilter();
}

$filter.addEventListener('input', applyFilter);
$rescan.addEventListener('click', scan);

document.addEventListener('DOMContentLoaded', scan);
