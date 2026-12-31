/* Addresses are plain paths. Links made when they came after a # still work: they are turned into paths, on arrival
   and whenever one is set later. */
const plain = () => {
  if (!location.hash.startsWith('#/')) return false;
  const [path, query] = location.hash.slice(1).split('?');
  history.replaceState(history.state, '', path + (query ? `?${query}` : location.search));
  return true;
};
plain();
addEventListener('hashchange', () => { if (plain()) dispatchEvent(new PopStateEvent('popstate', { state: history.state })); });
